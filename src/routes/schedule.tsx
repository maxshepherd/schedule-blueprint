import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { createClient } from '../lib/supabase';
import { ScheduleView } from '../components/ScheduleView';
import { TimeSlotGrid } from '../components/TimeSlotGrid';
import type { User, DayOfWeek, SlotWithActivity, TypedSupabaseClient } from '../types';

const schedule = new Hono();

// Apply auth middleware to all routes
schedule.use('*', requireAuth);

/**
 * Main schedule page
 */
schedule.get('/', async (c) => {
  const user = c.get('user') as User;
  const day = (c.req.query('day') || 'monday') as DayOfWeek;
  const supabase = createClient(c) as TypedSupabaseClient;

  // Fetch slots for the selected day
  const { data: slots, error } = await supabase
    .from('activity_slots')
    .select(
      `
      *,
      activity:activities(*)
    `
    )
    .eq('user_id', user.sub)
    .eq('day_of_week', day)
    .order('start_time');

  if (error) {
    console.error('Error fetching slots:', error);
    return c.html(
      <ScheduleView user={user} currentDay={day}>
        <TimeSlotGrid slots={[]} day={day} />
      </ScheduleView>
    );
  }

  const slotsWithActivity = (slots || []) as SlotWithActivity[];

  return c.html(
    <ScheduleView user={user} currentDay={day}>
      <TimeSlotGrid slots={slotsWithActivity} day={day} />
    </ScheduleView>
  );
});

/**
 * Get slots for a specific day (HTMX endpoint)
 */
schedule.get('/schedule/:day', async (c) => {
  const user = c.get('user') as User;
  const day = c.req.param('day') as DayOfWeek;
  const supabase = createClient(c) as TypedSupabaseClient;

  const { data: slots, error } = await supabase
    .from('activity_slots')
    .select(
      `
      *,
      activity:activities(*)
    `
    )
    .eq('user_id', user.sub)
    .eq('day_of_week', day)
    .order('start_time');

  if (error || !slots) {
    return c.html(<></>);
  }

  const slotsWithActivity = slots as SlotWithActivity[];

  // Return just the activity blocks
  return c.html(
    <>
      {slotsWithActivity.map((slot) => (
        <div
          class="activity-block"
          style={`
            grid-row: ${timeToGridRow(slot.start_time)} / span ${calculateRowSpan(slot.start_time, slot.end_time)};
            background-color: ${slot.activity.color};
          `}
          data-slot-id={slot.id}
          data-activity-id={slot.activity_id}
          draggable="true"
        >
          <div class="activity-time">
            {slot.start_time} - {slot.end_time}
          </div>
          <div
            class="activity-description"
            contenteditable={true}
            hx-patch={`/slot/${slot.id}`}
            hx-trigger="blur"
            hx-swap="none"
          >
            {slot.activity.description}
          </div>
          <div class="activity-actions">
            <button
              class="action-btn duplicate"
              hx-post={`/slot/${slot.id}/duplicate`}
              hx-confirm="Duplicate this activity to other days?"
              title="Duplicate"
            >
              ⎘
            </button>
            <button
              class="action-btn delete"
              hx-delete={`/slot/${slot.id}`}
              hx-confirm="Delete this activity?"
              hx-target="closest .activity-block"
              hx-swap="outerHTML swap:0.2s"
              title="Delete"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </>
  );
});

/**
 * Show new activity form (legacy modal - kept for compatibility)
 */
schedule.get('/slot/new', async (c) => {
  const user = c.get('user') as User;
  const day = (c.req.query('day') || 'monday') as DayOfWeek;
  const startTime = c.req.query('start_time') || '';
  const endTime = c.req.query('end_time') || '';

  return c.html(
    <div class="modal-content">
      <h2>Add Activity</h2>
      <form hx-post="/slot" hx-target="#modal" hx-swap="innerHTML">
        <input type="hidden" name="day_of_week" value={day} />
        <div class="form-group">
          <label for="description">Description</label>
          <input type="text" name="description" id="description" required class="form-input" />
        </div>
        <div class="form-group">
          <label for="color">Color</label>
          <input type="color" name="color" id="color" value="#3b82f6" class="form-input" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="start_time">Start Time</label>
            <input
              type="time"
              name="start_time"
              id="start_time"
              required
              class="form-input"
              step="900"
              value={startTime}
            />
          </div>
          <div class="form-group">
            <label for="end_time">End Time</label>
            <input type="time" name="end_time" id="end_time" required class="form-input" step="900" value={endTime} />
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn-secondary" onclick="document.getElementById('modal').innerHTML = ''">
            Cancel
          </button>
          <button type="submit" class="btn-primary">
            Add Activity
          </button>
        </div>
      </form>
    </div>
  );
});

/**
 * Create new activity and slot
 */
schedule.post('/slot', async (c) => {
  const user = c.get('user') as User;
  const body = await c.req.parseBody();
  const supabase = createClient(c) as TypedSupabaseClient;

  const description = body.description as string;
  const color = body.color as string;
  const dayOfWeek = body.day_of_week as DayOfWeek;
  const startTime = body.start_time as string;
  const endTime = body.end_time as string;

  // Create the activity first
  const { data: activity, error: activityError } = await supabase
    .from('activities')
    .insert({
      user_id: user.sub,
      description,
      color,
    } as any)
    .select()
    .single();

  if (activityError || !activity) {
    return c.html(
      <div class="error-message">Error creating activity: {activityError?.message || 'Unknown error'}</div>
    );
  }

  // Create the slot
  const { error: slotError } = await supabase.from('activity_slots').insert({
    activity_id: activity.id,
    user_id: user.sub,
    day_of_week: dayOfWeek,
    start_time: startTime,
    end_time: endTime,
  } as any);

  if (slotError) {
    return c.html(<div class="error-message">Error creating slot: {slotError.message}</div>);
  }

  // Trigger refresh and close modal
  return c.html(
    <div hx-trigger="load" hx-get={`/schedule/${dayOfWeek}`} hx-target=".activity-container" hx-swap="innerHTML">
      <script dangerouslySetInnerHTML={{ __html: "document.getElementById('modal').innerHTML = '';" }} />
    </div>
  );
});

/**
 * Update slot description (inline edit)
 */
schedule.patch('/slot/:id', async (c) => {
  const user = c.get('user') as User;
  const slotId = c.req.param('id');
  const supabase = createClient(c) as TypedSupabaseClient;

  // Get the form data
  const body = await c.req.parseBody();
  const description = (body.description as string) || '';

  // First get the slot to find the activity
  const { data: slot } = await supabase
    .from('activity_slots')
    .select('activity_id')
    .eq('id', slotId)
    .eq('user_id', user.sub)
    .single();

  if (!slot) {
    return c.text('Not found', 404);
  }

  // Update the activity description
  const { error } = await supabase
    .from('activities')
    .update({ description })
    .eq('id', slot.activity_id)
    .eq('user_id', user.sub);

  if (error) {
    return c.text('Error updating', 500);
  }

  return c.text('OK');
});

/**
 * Move slot to new time (drag and drop)
 */
schedule.patch('/slot/:id/move', async (c) => {
  const user = c.get('user') as User;
  const slotId = c.req.param('id');
  const body = await c.req.parseBody();
  const supabase = createClient(c) as TypedSupabaseClient;

  const startTime = body.start_time as string;
  const endTime = body.end_time as string;

  // Check for overlaps
  const { data: slot } = await supabase
    .from('activity_slots')
    .select('day_of_week')
    .eq('id', slotId)
    .eq('user_id', user.sub)
    .single();

  if (!slot) {
    return c.text('Not found', 404);
  }

  const { data: overlaps } = await supabase
    .from('activity_slots')
    .select('id')
    .eq('user_id', user.sub)
    .eq('day_of_week', slot.day_of_week)
    .neq('id', slotId)
    .or(`and(start_time.lt.${endTime},end_time.gt.${startTime})`);

  if (overlaps && overlaps.length > 0) {
    return c.text('Time slot conflicts with existing activity', 409);
  }

  // Update the slot
  const { error } = await supabase
    .from('activity_slots')
    .update({ start_time: startTime, end_time: endTime })
    .eq('id', slotId)
    .eq('user_id', user.sub);

  if (error) {
    return c.text('Error moving', 500);
  }

  return c.text('OK');
});

/**
 * Delete a slot
 */
schedule.delete('/slot/:id', async (c) => {
  const user = c.get('user') as User;
  const slotId = c.req.param('id');
  const supabase = createClient(c) as TypedSupabaseClient;

  const { error } = await supabase.from('activity_slots').delete().eq('id', slotId).eq('user_id', user.sub);

  if (error) {
    return c.text('Error deleting', 500);
  }

  return c.text('');
});

/**
 * Duplicate slot to other days
 */
schedule.post('/slot/:id/duplicate', async (c) => {
  const user = c.get('user') as User;
  const slotId = c.req.param('id');
  const supabase = createClient(c) as TypedSupabaseClient;

  // Get the original slot
  const { data: slot, error: fetchError } = await supabase
    .from('activity_slots')
    .select('*')
    .eq('id', slotId)
    .eq('user_id', user.sub)
    .single();

  if (fetchError || !slot) {
    return c.text('Not found', 404);
  }

  // For now, duplicate to all other days of the week
  const days: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const otherDays = days.filter((d) => d !== slot.day_of_week);

  const duplicates = otherDays.map((day) => ({
    activity_id: slot.activity_id,
    user_id: user.sub,
    day_of_week: day,
    start_time: slot.start_time,
    end_time: slot.end_time,
  }));

  const { error: insertError } = await supabase.from('activity_slots').insert(duplicates);

  if (insertError) {
    return c.text('Error duplicating', 500);
  }

  return c.text('Duplicated successfully!');
});

// Helper functions
function timeToGridRow(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 4 + minute / 15 + 1;
}

function calculateRowSpan(startTime: string, endTime: string): number {
  return timeToGridRow(endTime) - timeToGridRow(startTime);
}

export default schedule;
