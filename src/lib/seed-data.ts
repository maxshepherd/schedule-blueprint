import type { TypedSupabaseClient } from '../types';

/**
 * Example activities for new users
 */
const EXAMPLE_ACTIVITIES = [
  { description: 'Morning exercise', color: '#10b981' },
  { description: 'Make breakfast', color: '#f59e0b' },
  { description: 'Wake kids for school', color: '#ef4444' },
  { description: 'Work session', color: '#3b82f6' },
  { description: 'Lunch break', color: '#f59e0b' },
  { description: 'Team meeting', color: '#8b5cf6' },
  { description: 'Focused work', color: '#3b82f6' },
  { description: 'Pick up kids', color: '#ef4444' },
  { description: 'Make dinner', color: '#f59e0b' },
  { description: 'Family time', color: '#ec4899' },
  { description: 'Evening routine', color: '#6366f1' },
];

/**
 * Example schedule for Monday (a typical workday pattern)
 */
const MONDAY_SCHEDULE = [
  { activity: 'Morning exercise', start: '06:30', end: '07:00' },
  { activity: 'Make breakfast', start: '07:00', end: '07:15' },
  { activity: 'Wake kids for school', start: '07:15', end: '07:30' },
  { activity: 'Work session', start: '09:00', end: '12:00' },
  { activity: 'Lunch break', start: '12:00', end: '13:00' },
  { activity: 'Team meeting', start: '13:00', end: '14:00' },
  { activity: 'Focused work', start: '14:00', end: '17:00' },
  { activity: 'Pick up kids', start: '17:00', end: '17:30' },
  { activity: 'Make dinner', start: '18:00', end: '19:00' },
  { activity: 'Family time', start: '19:00', end: '21:00' },
  { activity: 'Evening routine', start: '21:00', end: '22:00' },
];

/**
 * Seeds a new user with example activities and a sample Monday schedule
 */
export async function seedUserData(supabase: TypedSupabaseClient, userId: string) {
  try {
    // Create all activities first
    const { data: activities, error: activitiesError } = await supabase
      .from('activities')
      .insert(
        EXAMPLE_ACTIVITIES.map((act) => ({
          user_id: userId,
          description: act.description,
          color: act.color,
        })) as any
      )
      .select();

    if (!activities) {
      console.error('No activities returned');
      return;
    }

    if (activitiesError) {
      console.error('Error creating activities:', activitiesError);
      return;
    }

    // Create a map of description to activity ID
    const activityMap = new Map(activities.map((act: any) => [act.description, act.id]));

    // Create Monday schedule slots
    const slots = MONDAY_SCHEDULE.map((slot) => ({
      activity_id: activityMap.get(slot.activity)!,
      user_id: userId,
      day_of_week: 'monday' as const,
      start_time: slot.start,
      end_time: slot.end,
    }));

    const { error: slotsError } = await supabase.from('activity_slots').insert(slots as any);

    if (slotsError) {
      console.error('Error creating slots:', slotsError);
      return;
    }

    console.log(`✓ Seeded example schedule for user ${userId}`);
  } catch (error) {
    console.error('Error seeding user data:', error);
  }
}

/**
 * Checks if a user already has activities
 */
export async function userHasData(supabase: TypedSupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from('activities').select('id').eq('user_id', userId).limit(1);

  return !error && data && data.length > 0;
}
