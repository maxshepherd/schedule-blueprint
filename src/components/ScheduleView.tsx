import type { FC } from 'hono/jsx';
import type { User, DayOfWeek } from '../types';
import { Layout } from './Layout';

interface ScheduleViewProps {
  user: User;
  currentDay: DayOfWeek;
  children: any;
}

const DAYS: DayOfWeek[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

/**
 * Main schedule view with day navigation and time grid
 */
export const ScheduleView: FC<ScheduleViewProps> = ({ user, currentDay, children }) => {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase() as DayOfWeek;

  return (
    <Layout title="My Schedule">
      <div class="app-container">
        {/* Header */}
        <header class="app-header">
          <h1>Schedule Blueprint</h1>
          <div class="user-info">
            <span>{user.email || user.user_metadata?.full_name}</span>
            <form action="/auth/logout" method="post">
              <button type="submit" class="logout-btn">
                Sign Out
              </button>
            </form>
          </div>
        </header>

        {/* Day Navigation */}
        <nav class="day-nav">
          {DAYS.map((day) => (
            <button
              class={`day-tab ${day === currentDay ? 'active' : ''} ${day === today ? 'today' : ''}`}
              hx-get={`/schedule/${day}`}
              hx-target=".activity-container"
              hx-swap="innerHTML"
              hx-push-url={`/?day=${day}`}
            >
              {day.charAt(0).toUpperCase() + day.slice(1)}
            </button>
          ))}
        </nav>

        {/* Schedule Content */}
        <main class="schedule-content" id="schedule-content">
          {children}
        </main>

        {/* Modal for forms */}
        <div id="modal" class="modal"></div>
      </div>

      {/* Drag and drop script */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
        // Initialize drag and drop only once
        if (!window.scheduleDragDropInitialized) {
          window.scheduleDragDropInitialized = true;
          window.draggedElement = null;
          window.draggedSlotId = null;

          document.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('activity-block')) {
              window.draggedElement = e.target;
              window.draggedSlotId = e.target.dataset.slotId;
              e.target.style.opacity = '0.5';
            }
          });

          document.addEventListener('dragend', (e) => {
            if (e.target.classList.contains('activity-block')) {
              e.target.style.opacity = '1';
            }
          });

          document.addEventListener('dragover', (e) => {
            e.preventDefault();
          });

          document.addEventListener('drop', (e) => {
            e.preventDefault();
            if (!window.draggedElement || !window.draggedSlotId) return;

            const grid = document.querySelector('.activity-container');
            if (!grid) return;

            const rect = grid.getBoundingClientRect();
            const y = e.clientY - rect.top + grid.scrollTop;
            
            // Calculate which 15-minute slot (each row is one slot)
            const rowHeight = 40; // Match CSS
            const slotIndex = Math.floor(y / rowHeight);
            
            // Convert slot index to time
            const hour = Math.floor(slotIndex / 4);
            const minute = (slotIndex % 4) * 15;
            const newStartTime = hour.toString().padStart(2, '0') + ':' + minute.toString().padStart(2, '0');
            
            // Get current duration
            const currentStart = window.draggedElement.querySelector('.activity-time').textContent.split(' - ')[0];
            const currentEnd = window.draggedElement.querySelector('.activity-time').textContent.split(' - ')[1];
            
            const [startH, startM] = currentStart.split(':').map(Number);
            const [endH, endM] = currentEnd.split(':').map(Number);
            const durationMinutes = (endH * 60 + endM) - (startH * 60 + startM);
            
            // Calculate new end time
            const newEndMinutes = hour * 60 + minute + durationMinutes;
            const newEndHour = Math.floor(newEndMinutes / 60);
            const newEndMinute = newEndMinutes % 60;
            const newEndTime = newEndHour.toString().padStart(2, '0') + ':' + newEndMinute.toString().padStart(2, '0');
            
            // Send update via HTMX
            htmx.ajax('PATCH', '/slot/' + window.draggedSlotId + '/move', {
              values: { start_time: newStartTime, end_time: newEndTime },
              target: 'body',
              swap: 'none'
            }).then(() => {
              htmx.trigger(document.body, 'activityUpdated');
            });
            
            window.draggedElement = null;
            window.draggedSlotId = null;
          });
        }

        // Auto-scroll to current time on load (can run multiple times)
        const currentLabel = document.querySelector('.time-label.current-time');
        if (currentLabel) {
          currentLabel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      `,
        }}
      />
    </Layout>
  );
};
