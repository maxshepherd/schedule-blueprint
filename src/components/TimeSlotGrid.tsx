import type { FC } from 'hono/jsx';
import type { SlotWithActivity, DayOfWeek } from '../types';

interface TimeSlotGridProps {
  slots: SlotWithActivity[];
  day: DayOfWeek;
}

/**
 * Generates all 15-minute time slots for 24 hours (00:00 - 23:45)
 */
function generateTimeSlots(): string[] {
  const slots: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
  }
  return slots;
}

/**
 * Calculates the grid row position for a time string
 */
function timeToGridRow(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 4 + minute / 15 + 1;
}

/**
 * Calculates the span (number of rows) between start and end time
 */
function calculateRowSpan(startTime: string, endTime: string): number {
  return timeToGridRow(endTime) - timeToGridRow(startTime);
}

/**
 * 24-hour time slot grid with scheduled activities
 */
export const TimeSlotGrid: FC<TimeSlotGridProps> = ({ slots, day }) => {
  const timeSlots = generateTimeSlots();
  const currentTime = new Date().toTimeString().slice(0, 5);

  return (
    <div class="time-grid" id="time-grid">
      {/* Time labels */}
      <div class="time-labels">
        {timeSlots
          .filter((_, i) => i % 4 === 0)
          .map((time) => (
            <div class={`time-label ${time === currentTime ? 'current-time' : ''}`} data-time={time}>
              {time}
            </div>
          ))}
      </div>

      {/* Activity slots */}
      <div
        class="activity-container"
        hx-get={`/schedule/${day}`}
        hx-trigger="load, activityUpdated from:body"
        hx-swap="innerHTML"
      >
        {/* Timeline guideline indicator */}
        <div class="timeline-guide" id="timeline-guide"></div>

        {slots.map((slot) => (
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
            <div class="activity-description-wrapper">
              <div
                class="activity-description"
                contenteditable={true}
                data-slot-id={slot.id}
                onblur="
                  const desc = this.textContent.trim();
                  const form = new FormData();
                  form.append('description', desc);
                  htmx.ajax('PATCH', '/slot/' + this.dataset.slotId, {
                    values: { description: desc },
                    swap: 'none'
                  });
                "
              >
                {slot.activity.description}
              </div>
            </div>
            <div class="activity-actions">
              <button
                class="action-btn duplicate"
                hx-post={`/slot/${slot.id}/duplicate`}
                hx-confirm="Duplicate this activity to other days?"
                hx-trigger="click"
                title="Duplicate"
              >
                ⎘
              </button>
              <button
                class="action-btn delete"
                hx-delete={`/slot/${slot.id}`}
                hx-confirm="Delete this activity?"
                hx-trigger="click"
                hx-target="closest .activity-block"
                hx-swap="outerHTML swap:0.2s"
                title="Delete"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Fixed add activity slide-out panel */}
      <div class="add-activity-panel" id="add-activity-panel">
        <button class="add-activity-btn" id="add-activity-btn" type="button">
          <span class="btn-icon">+</span>
          <span class="btn-text">Add Activity</span>
        </button>

        <div class="activity-form" id="activity-form">
          <h3>New Activity</h3>
          <form hx-post="/slot" hx-swap="none">
            <input type="hidden" name="day_of_week" value={day} id="form-day" />
            <div class="form-group">
              <label for="description">Description</label>
              <input
                type="text"
                name="description"
                id="description"
                required
                class="form-input"
                placeholder="e.g., Team meeting"
              />
            </div>
            <div class="form-group">
              <label for="color">Color</label>
              <input type="color" name="color" id="color" value="#3b82f6" class="form-input" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="start_time">Start Time</label>
                <input type="time" name="start_time" id="start_time" required class="form-input" step="900" />
              </div>
              <div class="form-group">
                <label for="end_time">End Time</label>
                <input type="time" name="end_time" id="end_time" required class="form-input" step="900" />
              </div>
            </div>
            <div class="form-actions">
              <button type="button" class="btn-secondary" id="cancel-activity-btn">
                Cancel
              </button>
              <button type="submit" class="btn-primary">
                Add Activity
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Form interaction script */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              const panel = document.getElementById('add-activity-panel');
              const btn = document.getElementById('add-activity-btn');
              const form = document.getElementById('activity-form');
              const cancelBtn = document.getElementById('cancel-activity-btn');
              const timeGrid = document.querySelector('.time-grid');
              const activityContainer = document.querySelector('.activity-container');
              const guide = document.getElementById('timeline-guide');
              
              // Calculate time at middle of viewport
              function getTimeAtViewportMiddle() {
                const rect = activityContainer.getBoundingClientRect();
                const viewportMiddle = window.innerHeight / 2;
                const containerTop = rect.top;
                const scrollTop = activityContainer.scrollTop;
                
                // Calculate position relative to container
                const relativeMiddle = viewportMiddle - containerTop + scrollTop;
                
                // Each row is 40px (15-minute slot)
                const rowHeight = 40;
                const slotIndex = Math.floor(relativeMiddle / rowHeight);
                
                // Convert to time
                const hour = Math.floor(slotIndex / 4);
                const minute = (slotIndex % 4) * 15;
                
                // Clamp to valid range (0-23 hours)
                const clampedHour = Math.max(0, Math.min(23, hour));
                const timeString = clampedHour.toString().padStart(2, '0') + ':' + minute.toString().padStart(2, '0');
                
                return { time: timeString, row: slotIndex + 1 };
              }
              
              // Calculate end time (30 mins after start)
              function getEndTime(startTime) {
                const [hour, minute] = startTime.split(':').map(Number);
                const totalMinutes = hour * 60 + minute + 30;
                const endHour = Math.floor(totalMinutes / 60);
                const endMinute = totalMinutes % 60;
                
                // Clamp to max 23:45
                if (endHour > 23 || (endHour === 23 && endMinute > 45)) {
                  return '23:45';
                }
                
                return endHour.toString().padStart(2, '0') + ':' + endMinute.toString().padStart(2, '0');
              }
              
              // Show guideline on hover
              btn.addEventListener('mouseenter', () => {
                const { row } = getTimeAtViewportMiddle();
                guide.style.gridRow = row;
                guide.classList.add('visible');
              });
              
              btn.addEventListener('mouseleave', () => {
                if (!panel.classList.contains('open')) {
                  guide.classList.remove('visible');
                }
              });
              
              // Open form
              btn.addEventListener('click', () => {
                panel.classList.add('open');
                
                // Set times based on viewport position
                const { time } = getTimeAtViewportMiddle();
                const endTime = getEndTime(time);
                
                document.getElementById('start_time').value = time;
                document.getElementById('end_time').value = endTime;
                
                // Keep guideline visible
                guide.classList.add('visible');
                
                // Focus description
                setTimeout(() => document.getElementById('description').focus(), 100);
              });
              
              // Close form
              function closeForm() {
                panel.classList.remove('open');
                guide.classList.remove('visible');
                form.querySelector('form').reset();
              }
              
              cancelBtn.addEventListener('click', closeForm);
              
              // Handle form submission
              form.querySelector('form').addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                
                fetch('/slot', {
                  method: 'POST',
                  body: formData
                }).then(() => {
                  // Trigger refresh
                  htmx.trigger(document.body, 'activityUpdated');
                  closeForm();
                });
              });
            })();
          `,
        }}
      />
    </div>
  );
};
