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
          <div class="header-actions">
            <button class="now-btn" id="now-btn" type="button">
              Now
            </button>
            <div class="user-info">
              <span>{user.email || user.user_metadata?.full_name}</span>
              <form action="/auth/logout" method="post">
                <button type="submit" class="logout-btn">
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </header>

        {/* Day Navigation Carousel */}
        <nav class="day-nav-carousel">
          <button class="nav-arrow nav-arrow-prev" id="prev-day" aria-label="Previous day">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>

          <div class="day-nav-wrapper">
            <div class="day-nav" data-current-day={currentDay}>
              {DAYS.map((day) => (
                <button
                  class={`day-tab ${day === currentDay ? 'active' : ''} ${day === today ? 'today' : ''}`}
                  data-day={day}
                  hx-get={`/schedule/${day}`}
                  hx-target=".activity-container"
                  hx-swap="innerHTML"
                  hx-push-url={`/?day=${day}`}
                >
                  {day.charAt(0).toUpperCase() + day.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button class="nav-arrow nav-arrow-next" id="next-day" aria-label="Next day">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </nav>

        {/* Schedule Content */}
        <main class="schedule-content" id="schedule-content">
          {children}
        </main>

        {/* Modal for forms */}
        <div id="modal" class="modal"></div>
      </div>

      {/* Drag and drop script + Day carousel navigation */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
        // "Now" button functionality
        (function() {
          const nowBtn = document.getElementById('now-btn');
          
          nowBtn.addEventListener('click', () => {
            const now = new Date();
            const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
            const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            const dayNav = document.querySelector('.day-nav');
            
            // Navigate to current day
            const currentDayTab = dayNav.querySelector(\`[data-day="\${currentDay}"]\`);
            if (currentDayTab && !currentDayTab.classList.contains('active')) {
              currentDayTab.click();
              
              // Wait for htmx to swap content, then scroll
              setTimeout(() => {
                scrollToCurrentTime();
              }, 100);
            } else {
              // Already on current day, just scroll
              scrollToCurrentTime();
            }
          });
          
          function scrollToCurrentTime() {
            const currentLabel = document.querySelector('.time-label.current-time');
            if (currentLabel) {
              currentLabel.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        })();

        // Day carousel navigation
        (function() {
          const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
          const dayNav = document.querySelector('.day-nav');
          const dayNavWrapper = document.querySelector('.day-nav-wrapper');
          const prevBtn = document.getElementById('prev-day');
          const nextBtn = document.getElementById('next-day');
          
          let currentDayIndex = DAYS.indexOf(dayNav.dataset.currentDay);
          let touchStartX = 0;
          let touchEndX = 0;
          
          function updateActiveClass(dayName) {
            // Remove active class from all tabs
            dayNav.querySelectorAll('.day-tab').forEach(tab => {
              tab.classList.remove('active');
            });
            
            // Add active class to the selected tab
            const selectedTab = dayNav.querySelector(\`[data-day="\${dayName}"]\`);
            if (selectedTab) {
              selectedTab.classList.add('active');
            }
          }
          
          function updateCarousel() {
            const activeTab = dayNav.querySelector('.day-tab.active');
            if (activeTab) {
              activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }
            
            // Update arrow visibility
            prevBtn.style.opacity = currentDayIndex === 0 ? '0.3' : '1';
            nextBtn.style.opacity = currentDayIndex === DAYS.length - 1 ? '0.3' : '1';
            prevBtn.style.pointerEvents = currentDayIndex === 0 ? 'none' : 'auto';
            nextBtn.style.pointerEvents = currentDayIndex === DAYS.length - 1 ? 'none' : 'auto';
          }
          
          function navigateToDay(direction) {
            const newIndex = currentDayIndex + direction;
            if (newIndex >= 0 && newIndex < DAYS.length) {
              currentDayIndex = newIndex;
              const newDay = DAYS[currentDayIndex];
              updateActiveClass(newDay);
              
              const dayTab = dayNav.querySelector(\`[data-day="\${newDay}"]\`);
              if (dayTab) {
                dayTab.click();
              }
              updateCarousel();
            }
          }
          
          // Listen for clicks on day tabs to update current index
          dayNav.addEventListener('click', (e) => {
            const dayTab = e.target.closest('.day-tab');
            if (dayTab) {
              const clickedDay = dayTab.dataset.day;
              currentDayIndex = DAYS.indexOf(clickedDay);
              updateActiveClass(clickedDay);
              updateCarousel();
            }
          });
          
          prevBtn.addEventListener('click', () => navigateToDay(-1));
          nextBtn.addEventListener('click', () => navigateToDay(1));
          
          // Swipe support for mobile
          dayNavWrapper.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
          }, { passive: true });
          
          dayNavWrapper.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
          }, { passive: true });
          
          function handleSwipe() {
            const swipeThreshold = 50;
            const diff = touchStartX - touchEndX;
            
            if (Math.abs(diff) > swipeThreshold) {
              if (diff > 0) {
                // Swipe left - next day
                navigateToDay(1);
              } else {
                // Swipe right - previous day
                navigateToDay(-1);
              }
            }
          }
          
          // Keyboard navigation
          document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              navigateToDay(-1);
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              navigateToDay(1);
            }
          });
          
          // Initialize carousel position
          updateCarousel();
        })();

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
