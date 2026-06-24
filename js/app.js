/**
 * Calendar Consequence Engine - Bootstrap and Global State Coordinator
 */

// Global Application State
window.appState = {
    currentProjectId: "p-helios",
    projects: [
        { id: "p-helios", name: "Project Helios (Cloud Platform Migration)" },
        { id: "p-sentinel", name: "Project Sentinel (Compliance Security Upgrade)" }
    ],
    tasks: [
        // --- Project Helios Tasks ---
        {
            id: "task-h1",
            projectId: "p-helios",
            name: "Define Migration Strategy & Architecture",
            team: "Product",
            assignee: "Sarah Connor",
            startDate: "2026-10-05",
            durationDays: 4,
            originalDurationDays: 4,
            dependencies: [],
            isMilestone: false
        },
        {
            id: "task-h2",
            projectId: "p-helios",
            name: "Provision Cloud Sandbox Environments",
            team: "Platform",
            assignee: "Linus Torvalds",
            startDate: "2026-10-05",
            durationDays: 5,
            originalDurationDays: 5,
            dependencies: [],
            isMilestone: false
        },
        {
            id: "task-h3",
            projectId: "p-helios",
            name: "Database Migration Scripting",
            team: "Backend",
            assignee: "Guido van Rossum",
            startDate: "2026-10-12", // Starts after H1 & H2 finish
            durationDays: 6,
            originalDurationDays: 6,
            dependencies: ["task-h1", "task-h2"],
            isMilestone: false
        },
        {
            id: "task-h4",
            projectId: "p-helios",
            name: "Refactor Frontend API Bindings",
            team: "Frontend",
            assignee: "Brendan Eich",
            startDate: "2026-10-12", // Starts after H1 finishes
            durationDays: 5,
            originalDurationDays: 5,
            dependencies: ["task-h1"],
            isMilestone: false
        },
        {
            id: "task-h5",
            projectId: "p-helios",
            name: "Integration Testing & Bug Fixes",
            team: "QA / Testing",
            assignee: "Grace Hopper",
            startDate: "2026-10-20", // Starts after H3 & H4 finish
            durationDays: 5,
            originalDurationDays: 5,
            dependencies: ["task-h3", "task-h4"],
            isMilestone: false
        },
        {
            id: "task-h6",
            projectId: "p-helios",
            name: "Helios Project Launch Date",
            team: "Product",
            assignee: "Jane Doe",
            startDate: "2026-10-27", // Starts after H5 finishes
            durationDays: 2,
            originalDurationDays: 2,
            dependencies: ["task-h5"],
            isMilestone: true
        },

        // --- Project Sentinel Tasks ---
        {
            id: "task-s1",
            projectId: "p-sentinel",
            name: "Security Infrastructure Auditing",
            team: "Security",
            assignee: "Bruce Schneier",
            startDate: "2026-10-05",
            durationDays: 6,
            originalDurationDays: 6,
            dependencies: [],
            isMilestone: false
        },
        {
            id: "task-s2",
            projectId: "p-sentinel",
            name: "Firewall Rule Reconfiguration",
            team: "Platform",
            assignee: "Linus Torvalds",
            startDate: "2026-10-13",
            durationDays: 4,
            originalDurationDays: 4,
            dependencies: ["task-s1"],
            isMilestone: false
        },
        {
            id: "task-s3",
            projectId: "p-sentinel",
            name: "IAM Role Refactoring",
            team: "Backend",
            assignee: "Ada Lovelace",
            startDate: "2026-10-13",
            durationDays: 5,
            originalDurationDays: 5,
            dependencies: ["task-s1"],
            isMilestone: false
        },
        {
            id: "task-s4",
            projectId: "p-sentinel",
            name: "End-to-End Penetration Test",
            team: "Security",
            assignee: "Bruce Schneier",
            startDate: "2026-10-20",
            durationDays: 5,
            originalDurationDays: 5,
            dependencies: ["task-s2", "task-s3"],
            isMilestone: false
        },
        {
            id: "task-s5",
            projectId: "p-sentinel",
            name: "Compliance Audit Audit Sign-off",
            team: "Product",
            assignee: "Jane Doe",
            startDate: "2026-10-27",
            durationDays: 2,
            originalDurationDays: 2,
            dependencies: ["task-s4"],
            isMilestone: true
        }
    ],
    // Calendar Meetings (Jane Doe's Team Calendar, Week of Oct 5-9, 2026)
    // dayOfWeek: 0 = Mon, 1 = Tue, 2 = Wed, 3 = Thu, 4 = Fri
    meetings: [
        { id: "meet-su", title: "Daily Standup", time: "9:30 AM", durationMinutes: 30, dayOfWeek: 0, isRecurring: true, declinable: false, declined: false },
        { id: "meet-su1", title: "Daily Standup", time: "9:30 AM", durationMinutes: 30, dayOfWeek: 1, isRecurring: true, declinable: false, declined: false },
        { id: "meet-su2", title: "Daily Standup", time: "9:30 AM", durationMinutes: 30, dayOfWeek: 2, isRecurring: true, declinable: false, declined: false },
        { id: "meet-su3", title: "Daily Standup", time: "9:30 AM", durationMinutes: 30, dayOfWeek: 3, isRecurring: true, declinable: false, declined: false },
        { id: "meet-su4", title: "Daily Standup", time: "9:30 AM", durationMinutes: 30, dayOfWeek: 4, isRecurring: true, declinable: false, declined: false },
        
        { id: "meet-arch", title: "Architecture Review", time: "1:00 PM", durationMinutes: 120, dayOfWeek: 1, isRecurring: true, declinable: true, declined: false },
        { id: "meet-plan", title: "Sprint Planning", time: "10:00 AM", durationMinutes: 90, dayOfWeek: 0, isRecurring: true, declinable: false, declined: false },
        { id: "meet-sync", title: "Cross-team Sync", time: "2:00 PM", durationMinutes: 90, dayOfWeek: 2, isRecurring: true, declinable: true, declined: false },
        { id: "meet-retro", title: "Sprint Retrospective", time: "3:30 PM", durationMinutes: 60, dayOfWeek: 4, isRecurring: true, declinable: false, declined: false },
        
        // One-off overload meetings (specifically targeted for October 2026 dashboard analysis)
        { id: "oneoff-sec", title: "⚠️ Emergency Security Audit", time: "3:00 PM", durationMinutes: 120, dayOfWeek: 1, isRecurring: false, declinable: false, declined: false },
        { id: "oneoff-bud", title: "⚠️ Q4 Budget Realignment", time: "10:00 AM", durationMinutes: 90, dayOfWeek: 2, isRecurring: false, declinable: false, declined: false },
        { id: "oneoff-ho", title: "Helios Handover Review", time: "2:00 PM", durationMinutes: 120, dayOfWeek: 3, isRecurring: false, declinable: true, declined: false }
    ],
    // Focus Blocks booked by user
    focusBlocks: [
        { id: "fb-initial", dayOfWeek: 4, dayNum: 9, timeSlot: "1:00 PM - 3:00 PM", recurring: false } // Friday Focus block
    ],
    metrics: {},
    focusAnalysis: {}
};

/**
 * Bootstrap Initialization
 */
document.addEventListener("DOMContentLoaded", () => {
    // Populate project selector dropdown
    const projSelector = document.getElementById("projectSelector");
    projSelector.innerHTML = "";
    
    window.appState.projects.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name;
        projSelector.appendChild(opt);
    });

    // Handle project selector change
    projSelector.addEventListener("change", (e) => {
        window.appState.currentProjectId = e.target.value;
        
        // Reset selected task in tasks simulator
        selectedSimulatorTaskId = null;
        
        // Recalculate and render
        runAnalyticsAndSimulations();
        refreshCurrentPage();
    });

    // Run first calculations
    runAnalyticsAndSimulations();

    // Initialize Navigation routing
    initNavigation();

    // Initialize Modal parameters
    initModal();

    // Initialize calendar buttons click bindings
    initCalendarNavigation();

    // Bind Quick Add Task triggers
    bindQuickButtons();

    // Render global header badges
    renderTopbarBadges();
});

/**
 * Execute calculation engine runs and store updated evaluations globally
 */
function runAnalyticsAndSimulations() {
    const state = window.appState;
    
    // 1. Run Consequence delay propagation
    const engineResults = runConsequenceEngine(state.tasks);
    state.tasks = engineResults.tasks;
    state.metrics = engineResults.metrics;

    // 2. Run Focus Defender analyzer
    state.focusAnalysis = analyzeFocusTime(state.meetings, state.focusBlocks);
}

/**
 * Refresh current active hash route page
 */
function refreshCurrentPage() {
    const hash = window.location.hash.substring(1) || 'dashboard';
    
    // Refresh Topbar badges
    renderTopbarBadges();

    if (hash === 'dashboard') {
        renderDashboardPage();
    } else if (hash === 'tasks') {
        renderTasksPage();
    } else if (hash === 'calendar') {
        renderCalendarPage();
    } else if (hash === 'analytics') {
        renderAnalyticsPage();
    }
}
