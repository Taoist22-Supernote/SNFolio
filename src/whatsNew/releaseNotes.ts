import type {Release} from './versionLogic';

/**
 * SNFolio version history, newest first. The first entry is what What's New shows, so it
 * must match package.json's version (a test checks this). Written from the GitHub
 * release notes, shortened to lines that read well on the device. Builds 0.1.7–0.1.8,
 * 0.1.10, 0.1.13–0.1.16 and 0.1.19 were never released.
 */
export const RELEASES: Release[] = [
  {
    version: '0.1.39',
    date: 'Dec 2026',
    summary: 'Handwriting added to the calendar is marked in your note.',
    items: [
      'Add to Calendar leaves a mark beside your writing: ☐ due Fri 11/20, or 📅 with the time. Ticking the task turns it to ☑.',
      '📍 on the item goes back to where you wrote it. Opened from that notebook, 📝 From this note lists what came from it.',
      'Lasso several lines to add each as its own task or event.',
      'A new task can be planned, and given its own note, as soon as it is saved.',
      'Fixed: Add to Calendar could stop on the Month view when SNFolio had to start.',
    ],
  },
  {
    version: '0.1.38',
    date: 'Dec 2026',
    summary: "What's New, Version History, and opening on today.",
    items: [
      "This What's New screen appears once after each update.",
      'Version History is the last row of the Guide (⚙ → 📖 Guide).',
      'The toolbar button opens SNFolio on today, keeping the view you were in.',
    ],
  },
  {
    version: '0.1.37',
    date: '4 Dec 2026',
    summary: 'Built for the official plugin firmware.',
    items: [
      'Runs on Chauvet 3.31.45 Beta (Manta and Nomad) and 2.28.42 Beta (A5 X and A6 X). On earlier firmware, stay on 0.1.36.',
      'A built-in Guide: ⚙ → 📖 Guide.',
      'Resurface follows Atoms due dates, and Not Now snoozes an idea for a week.',
    ],
  },
  {
    version: '0.1.36',
    date: '18 Nov 2026',
    items: [
      'Plan from steps: break an assignment into steps instead of one task on the last day.',
      'A Project with a start date shows its week at the top, for example Week 4 of 9.',
      'Short work blocks end their title with ⏱ for their actions.',
      'Fixed: sessions ahead of a task finished early counted as done in the Weekly Review.',
      'The workspace is saved in a single transaction.',
    ],
  },
  {
    version: '0.1.35',
    date: '17 Nov 2026',
    items: ['Ticking the last planned session of a task asks whether to finish the task or keep it open.'],
  },
  {
    version: '0.1.34',
    date: '15 Nov 2026',
    items: [
      'Several work sessions per task, each its own block on the Schedule.',
      "Work blocks open the task's note or PDF, or create a note.",
      'The planner warns when a time overlaps an event or another session.',
      'Weekly Review shows Work Time: planned, done, missed and still-ahead hours.',
    ],
  },
  {
    version: '0.1.33',
    date: '15 Nov 2026',
    items: [
      'Give a task a work time separate from its due date with the Plan button.',
      'Planned tasks show as dashed blocks on the Schedule; the one in progress shows ▶ NOW.',
    ],
  },
  {
    version: '0.1.32',
    date: '11 Nov 2026',
    items: [
      'A 💡 Resurface strip in the Day Planner shows ideas from the Atoms plugin.',
      'On Manta, Journal and Focus sit above the Schedule.',
      'No Date shows three tasks, then a link to the rest.',
    ],
  },
  {
    version: '0.1.31',
    date: '14 Oct 2026',
    items: ["Day View's Upcoming tasks are grouped by month."],
  },
  {
    version: '0.1.30',
    date: '9 Oct 2026',
    summary: 'Calendar items can become tasks.',
    items: ['Make a calendar item a task, add a new task for it, or attach an existing one. Nothing is written back to the calendar.'],
  },
  {
    version: '0.1.29',
    date: '8 Oct 2026',
    items: ['A note template can be a .note, not only a background image. An existing note is never overwritten.'],
  },
  {
    version: '0.1.28',
    date: '23 Sep 2026',
    items: [
      'Remove synced events, or the whole calendar account, from SNFolio.',
      'The calendar is much faster on a busy account.',
    ],
  },
  {
    version: '0.1.27',
    date: '21 Sep 2026',
    items: [
      'Project cards show overdue items plus this week and next.',
      'Collapse a project card to one line with ▾.',
    ],
  },
  {
    version: '0.1.26',
    date: '21 Sep 2026',
    items: [
      "Auto-file words match an item's title, location or category.",
      'File a whole calendar under one Project, or review unfiled items in bulk.',
    ],
  },
  {
    version: '0.1.25',
    date: '21 Sep 2026',
    items: [
      'Projects organised week by week, with week folders.',
      'Automatic daily backups, auto-filing from calendars, and Undo.',
    ],
  },
  {
    version: '0.1.24',
    date: '14 Sep 2026',
    items: [
      'The floating SN icon is removed; it could stop Add Task, Link Note and Quick Add responding.',
      'SNFolio never deletes notes. Deleting an event or task unlinks its note and tells you which note was kept.',
    ],
  },
  {
    version: '0.1.23',
    date: '13 Sep 2026',
    items: [
      'Recent Files remembers up to 12 notes, PDFs and EPUBs, with Browse Files.',
      'Fixed: a startup race could overwrite saved tasks and events.',
    ],
  },
  {
    version: '0.1.22',
    date: '13 Sep 2026',
    items: [
      'Collapsible sections in the Nomad Day Planner and Weekly Review.',
      'New tasks and events can link an existing note before saving.',
    ],
  },
  {
    version: '0.1.21',
    date: '12 Sep 2026',
    items: [
      'Outlook and embedded calendar time zones are understood.',
      'A 12-hour or 24-hour clock setting.',
    ],
  },
  {
    version: '0.1.20',
    date: '11 Sep 2026',
    items: ['Time-zone-aware recurring events, daylight saving, and recurrence exceptions.'],
  },
  {
    version: '0.1.18',
    date: '8 Sep 2026',
    items: ['Link tasks to existing notebooks; linked tasks show Open Note.'],
  },
  {
    version: '0.1.17',
    date: '1 Sep 2026',
    items: [
      'Archive Project and Area folders into an Archive folder you choose.',
      'Choose where an event note is created.',
      'Create linked notes for tasks.',
    ],
  },
  {
    version: '0.1.12',
    date: '31 Aug 2026',
    items: ['Safe archive folder moves, with warnings, collision protection and rollback.'],
  },
  {
    version: '0.1.11',
    date: '30 Aug 2026',
    items: [
      'Projects use one order across both PARA panes.',
      'Larger text and separate cards for open and completed deliverables.',
    ],
  },
  {
    version: '0.1.9',
    date: '29 Aug 2026',
    items: [
      'Choose the Projects, Areas, Resources and Archive folders.',
      'A folder browser for internal storage and SD cards.',
    ],
  },
  {
    version: '0.1.6',
    date: '27 Aug 2026',
    items: [
      'Month and Week calendars, Day Planner and Weekly Review navigation.',
      'Redesigned PARA project overviews.',
    ],
  },
  {
    version: '0.1.5',
    date: '25 Aug 2026',
    items: ['Updated for the permission-aware plugin system.'],
  },
  {
    version: '0.1.4',
    date: '25 Aug 2026',
    items: [
      'Choose a CalDAV task list, and pause task sync.',
      'Device-only tasks stay private unless you upload them.',
    ],
  },
  {
    version: '0.1.3',
    date: '24 Aug 2026',
    items: ['Remove imported and subscribed calendars.', 'Fixed duplicate events after a reinstall.'],
  },
  {
    version: '0.1.2',
    date: '22 Aug 2026',
    items: ['Compass is now SNFolio.'],
  },
  {
    version: '0.1.1',
    date: '22 Aug 2026',
    items: [
      'Event notes open directly with your template.',
      'Handwriting entry is more responsive.',
      'Area tasks appear under PARA → Areas.',
    ],
  },
  {
    version: '0.1.0',
    date: '21 Aug 2026',
    summary: 'First release, as Compass.',
    items: [
      'Month and Day calendar views.',
      'Google Calendar subscriptions through private iCal feeds.',
      'PARA projects, tasks and linked notes.',
    ],
  },
];
