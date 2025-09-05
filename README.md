# Daybook — Journal • Tasks • Habits

A minimalist, framework-free productivity app where each day has a journal, tasks, and three configurable habit sliders, all linked to a monthly calendar.

## Run
- Open `index.html` in your browser.

## Features
- Month calendar with day indicators for journal/habits
- Day panel: journal textarea, checklist tasks, habit sliders (0–3)
- Streaks and task completion stats
- LocalStorage persistence
- Import/Export JSON
- Responsive and accessible

## Interview Talking Points
- Calendar generation: Monday-first, placeholders for offset, semantic grid
- State design: normalized by day key `YYYY-MM-DD`
- Streak computation across month; live chips in calendar
- Progressive enhancement: `<dialog>` for settings, native controls


