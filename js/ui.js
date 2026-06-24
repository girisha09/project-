/**
 * Calendar Consequence Engine - UI Renderer and Interaction Manager
 */

// Keep track of Chart instances to destroy them before rendering new ones
let teamChartInstance = null;
let riskChartInstance = null;

// Keep track of the currently selected task ID in the simulator panel
let selectedSimulatorTaskId = null;

// Initialize Lucide icons
function updateIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

/**
 * Navigation Router
 */
function initNavigation() {
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    const sections = document.querySelectorAll('.page-viewport .page-section');
    const inlineTriggers = document.querySelectorAll('.nav-trigger');

    function navigateTo(pageId) {
        // Update sidebar active state
        navItems.forEach(item => {
            if (item.getAttribute('data-page') === pageId) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Show/hide sections
        sections.forEach(section => {
            if (section.id === pageId) {
                section.classList.add('active');
            } else {
                section.classList.remove('active');
            }
        });

        // Close mobile menu if open
        document.querySelector('.sidebar').classList.remove('open');

        // Trigger page-specific renders if needed
        if (pageId === 'calendar') {
            renderCalendarPage();
        } else if (pageId === 'analytics') {
            renderAnalyticsPage();
        } else if (pageId === 'tasks') {
            renderTasksPage();
        } else if (pageId === 'dashboard') {
            renderDashboardPage();
        }
        
        updateIcons();
    }

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const pageId = item.getAttribute('data-page');
            window.location.hash = pageId;
            navigateTo(pageId);
        });
    });

    inlineTriggers.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-target');
            window.location.hash = target;
            navigateTo(target);
        });
    });

    // Check hash on load
    const hash = window.location.hash.substring(1);
    if (hash && document.getElementById(hash)) {
        navigateTo(hash);
    } else {
        navigateTo('dashboard');
    }

    // Mobile Menu Controls
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileCloseBtn = document.getElementById('mobileCloseBtn');
    const sidebar = document.querySelector('.sidebar');

    mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.add('open');
    });

    mobileCloseBtn.addEventListener('click', () => {
        sidebar.classList.remove('open');
    });
}

/**
 * Topbar Global Badges Render
 */
function renderTopbarBadges() {
    const globalRiskVal = document.getElementById('globalRiskVal');
    const globalRiskBadge = document.getElementById('globalRiskBadge');
    const globalFocusVal = document.getElementById('globalFocusVal');
    const globalFocusBadge = document.getElementById('globalFocusBadge');

    const risk = window.appState.metrics.riskScore;
    const focus = window.appState.focusAnalysis.focusScore;

    // Update risk
    globalRiskVal.textContent = risk;
    if (risk > 30) {
        globalRiskBadge.classList.add('has-risk');
    } else {
        globalRiskBadge.classList.remove('has-risk');
    }

    // Update focus
    globalFocusVal.textContent = `${focus}%`;
    if (focus < 65) {
        globalFocusBadge.classList.add('bad-focus');
    } else {
        globalFocusBadge.classList.remove('bad-focus');
    }
}

/**
 * Page 1: Dashboard Page Rendering
 */
function renderDashboardPage() {
    const state = window.appState;
    const metrics = state.metrics;
    
    // Update core card gauges
    document.getElementById('dashRiskScore').textContent = metrics.riskScore;
    document.getElementById('dashFocusScore').textContent = state.focusAnalysis.focusScore;
    document.getElementById('dashBottlenecks').textContent = metrics.delayedTasksCount;
    
    // Risk Trend Text
    const riskTrend = document.getElementById('dashRiskTrend');
    if (metrics.riskScore === 0) {
        riskTrend.textContent = "No immediate downstream delay risks detected.";
        riskTrend.className = "metric-trend text-muted";
    } else if (metrics.riskScore < 40) {
        riskTrend.textContent = "Low risk. Minor team-level delays predicted.";
        riskTrend.className = "metric-trend text-warning";
    } else {
        riskTrend.textContent = `Critical. ${metrics.totalDelayDays}-day milestone delay predicted!`;
        riskTrend.className = "metric-trend text-danger";
    }

    // Focus Trend Text
    const focusTrend = document.getElementById('dashFocusTrend');
    const focusScore = state.focusAnalysis.focusScore;
    if (focusScore >= 80) {
        focusTrend.textContent = `Excellent. Team has ${state.focusAnalysis.meetingHours}h meetings (${state.focusAnalysis.meetingPercentage}%).`;
    } else if (focusScore >= 60) {
        focusTrend.textContent = `Moderate meeting load. Context switching detected on Tue/Wed.`;
    } else {
        focusTrend.textContent = `Severe fragmentation. Suggest shielding Tuesday focus block.`;
    }

    // Bottlenecks text
    const bottleneckText = document.getElementById('dashBottlenecksText');
    if (metrics.delayedTasksCount === 0) {
        bottleneckText.textContent = "All critical paths are on track.";
        bottleneckText.style.color = "var(--color-success)";
    } else {
        bottleneckText.textContent = `${metrics.delayedTasksCount} task(s) currently delayed.`;
        bottleneckText.style.color = "var(--color-danger)";
    }

    // Est Launch Date
    const launchImpact = document.getElementById('dashLaunchImpact');
    const launchImpactText = document.getElementById('dashLaunchImpactText');
    const launchIcon = document.getElementById('dashLaunchImpactIcon');

    // Find Project Launch/Milestone task
    const milestone = state.tasks.find(t => t.isMilestone && t.projectId === state.currentProjectId);
    if (milestone) {
        const origEndDate = DateUtils.addDays(milestone.startDate, milestone.originalDurationDays);
        if (metrics.totalDelayDays > 0) {
            launchImpact.textContent = `+${metrics.totalDelayDays}d`;
            launchImpact.style.color = "var(--color-danger)";
            launchImpactText.innerHTML = `Pushed to <span style="font-weight:700; color:var(--color-danger)">${milestone.calculatedEndDate}</span>`;
            launchIcon.className = "metric-icon danger";
        } else {
            launchImpact.textContent = "On Time";
            launchImpact.style.color = "var(--color-success)";
            launchImpactText.textContent = `Targeting ${origEndDate}`;
            launchIcon.className = "metric-icon success";
        }
    }

    // Render Consequence Ticker
    const ticker = document.getElementById('consequenceFeed');
    ticker.innerHTML = "";

    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);
    const delayedTasks = activeTasks.filter(t => t.isDelayed);

    if (delayedTasks.length === 0) {
        ticker.innerHTML = `
            <div class="empty-state">
                <i data-lucide="sparkles" style="color: var(--color-success)"></i>
                <p>No active calendar scheduling consequences. Move to the <strong>Tasks</strong> page to simulate a delay.</p>
            </div>
        `;
    } else {
        delayedTasks.forEach(task => {
            const affectedList = activeTasks.filter(t => t.affectedBy.includes(task.id));
            const affectedNames = affectedList.map(t => t.name);
            const affectedTeams = Array.from(new Set(affectedList.map(t => t.team)));
            
            let itemClass = "feed-item warning";
            let iconName = "alert-triangle";
            
            if (task.downstreamDelaysCount > 2) {
                itemClass = "feed-item danger";
                iconName = "shield-alert";
            }

            let impactSummary = "";
            if (affectedList.length > 0) {
                impactSummary = `Pushes back ${affectedList.length} downstream tasks: ${affectedNames.join(", ")}.`;
            } else {
                impactSummary = "Slippage absorbed by buffer. No direct dependencies affected.";
            }

            const item = document.createElement('div');
            item.className = itemClass;
            item.innerHTML = `
                <div class="feed-icon"><i data-lucide="${iconName}"></i></div>
                <div class="feed-details">
                    <div class="feed-header">
                        <strong class="feed-title">"${task.name}" delayed by ${task.delayDays} days</strong>
                        <span class="feed-meta">Owner: ${task.assignee} (${task.team})</span>
                    </div>
                    <p class="feed-desc">${impactSummary}</p>
                    <div class="feed-impact">
                        ${affectedTeams.map(t => `<span class="badge badge-slate">${t} team blocked</span>`).join("")}
                        ${task.downstreamDelaysCount > 0 ? `<span class="badge badge-red">${task.downstreamDelaysCount} affected tasks</span>` : ''}
                    </div>
                </div>
            `;
            ticker.appendChild(item);
        });
    }

    // Render Focus Tips in Dashboard
    const focusTips = document.getElementById('dashFocusTips');
    focusTips.innerHTML = "";
    if (state.focusAnalysis.recommendations.length === 0) {
        focusTips.innerHTML = `
            <div class="widget-tip">
                <i data-lucide="info"></i>
                <div>Your calendar is balanced. Focus slots are adequate.</div>
            </div>
        `;
    } else {
        state.focusAnalysis.recommendations.slice(0, 2).forEach(rec => {
            const tip = document.createElement('div');
            tip.className = "widget-tip";
            tip.innerHTML = `
                <i data-lucide="shield-alert"></i>
                <div>
                    <strong>Optimize ${rec.dayName}:</strong> Block ${rec.potentialHours}h in afternoon. Focus Score would rise +5%.
                </div>
            `;
            focusTips.appendChild(tip);
        });
    }

    // Render Delay Detective insight in Dashboard
    const detectiveInsight = document.getElementById('dashDetectiveInsight');
    const milestoneTask = state.tasks.find(t => t.isMilestone && t.projectId === state.currentProjectId);
    
    if (milestoneTask && metrics.totalDelayDays > 0) {
        const diagnostics = runDelayDetective(milestoneTask.id, activeTasks);
        if (diagnostics && diagnostics.rootCause) {
            detectiveInsight.innerHTML = `
                <div style="font-size:12px;">
                    <div class="d-flex align-items-center gap-2 mb-2">
                        <span class="badge badge-red" style="font-weight:700">Root Cause Found</span>
                        <span>"${diagnostics.rootCause.name}"</span>
                    </div>
                    <p class="text-muted" style="line-height:1.4">${diagnostics.explanation.substring(0, 130)}...</p>
                </div>
            `;
        } else {
            detectiveInsight.innerHTML = `<p class="text-muted small">Timeline trace yields no critical blocking dependencies.</p>`;
        }
    } else {
        detectiveInsight.innerHTML = `
            <div class="d-flex align-items-center gap-2 text-success small">
                <i data-lucide="check" style="width:16px;height:16px;"></i>
                <span>Initiative timeline is fully on track. No delays to analyze.</span>
            </div>
        `;
    }
}

/**
 * Page 2: Tasks Page Rendering
 */
function renderTasksPage() {
    const state = window.appState;
    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);
    const tbody = document.getElementById('tasksTableBody');
    tbody.innerHTML = "";

    // Sort: Milestone tasks last, others by date
    const sortedTasks = [...activeTasks].sort((a, b) => {
        if (a.isMilestone !== b.isMilestone) return a.isMilestone ? 1 : -1;
        return a.startDate.localeCompare(b.startDate);
    });

    sortedTasks.forEach(task => {
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        if (selectedSimulatorTaskId === task.id) {
            tr.style.backgroundColor = 'var(--color-brand-light)';
        }

        // Dependencies list badge elements
        let depBadges = "";
        if (task.dependencies && task.dependencies.length > 0) {
            task.dependencies.forEach(depId => {
                const dep = activeTasks.find(t => t.id === depId);
                if (dep) {
                    depBadges += `<span class="badge badge-blue" title="${dep.name}">${dep.name.substring(0, 12)}...</span> `;
                }
            });
        } else {
            depBadges = `<span style="color:var(--color-text-subtle);font-size:11px;">None</span>`;
        }

        // Risk level classification
        let riskBadge = `<span class="badge badge-slate">Low</span>`;
        if (task.downstreamDelaysCount > 2) {
            riskBadge = `<span class="badge badge-red">Critical</span>`;
        } else if (task.downstreamDelaysCount > 0) {
            riskBadge = `<span class="badge badge-orange">Medium</span>`;
        }

        const delayValClass = task.delayDays === 0 ? 'none' : (task.downstreamDelaysCount > 2 ? 'critical-delay' : 'has-delay');
        const milestoneIcon = task.isMilestone ? '🏁 ' : '';

        tr.innerHTML = `
            <td>
                <div class="task-name-cell">
                    <span class="task-title">${milestoneIcon}${task.name}</span>
                    <span class="task-deps">Deps: ${depBadges}</span>
                </div>
            </td>
            <td>
                <span class="badge badge-slate">${task.team}</span>
                <div style="font-size:11px;color:var(--color-text-subtle);margin-top:2px;">${task.assignee}</div>
            </td>
            <td>
                <div style="font-weight:500;">${task.calculatedStartDate}</div>
                <div style="font-size:11px;color:var(--color-text-subtle)">to ${task.calculatedEndDate}</div>
            </td>
            <td>
                <div class="delay-control-cell" onclick="event.stopPropagation()">
                    <input type="range" class="delay-slider" min="0" max="25" value="${task.delayDays}" data-id="${task.id}">
                    <span class="delay-val-badge ${delayValClass}">${task.delayDays}d</span>
                </div>
            </td>
            <td>${riskBadge}</td>
            <td onclick="event.stopPropagation()">
                <div class="d-flex gap-2">
                    <button class="btn btn-outline btn-sm edit-task-btn" data-id="${task.id}" title="Edit"><i data-lucide="edit-2" style="width:14px;height:14px;"></i></button>
                    ${!task.isMilestone ? `<button class="btn btn-outline btn-sm delete-task-btn" data-id="${task.id}" title="Delete" style="color:var(--color-danger)"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>` : ''}
                </div>
            </td>
        `;

        // Row Click: Opens/updates Detail Simulator Panel
        tr.addEventListener('click', () => {
            selectedSimulatorTaskId = task.id;
            renderTasksPage(); // Re-render to show selection highlight
        });

        tbody.appendChild(tr);
    });

    // Wire up sliders
    document.querySelectorAll('.delay-slider').forEach(slider => {
        slider.addEventListener('input', (e) => {
            const taskId = slider.getAttribute('data-id');
            const delayVal = parseInt(slider.value);
            
            // Update state
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                task.durationDays = task.originalDurationDays + delayVal;
                
                // Recalculate
                const results = runConsequenceEngine(state.tasks);
                state.tasks = results.tasks;
                state.metrics = results.metrics;
                
                // Render topbar and current panel content
                renderTopbarBadges();
                
                // Render table delay value badge and simulator side panel in real-time
                const badge = slider.nextElementSibling;
                badge.textContent = `${delayVal}d`;
                badge.className = `delay-val-badge ${delayVal === 0 ? 'none' : (task.downstreamDelaysCount > 2 ? 'critical-delay' : 'has-delay')}`;
                
                // Check if current task is the selected one in the simulator panel, update it
                if (selectedSimulatorTaskId === taskId) {
                    renderSimulatorPanel(taskId);
                }
            }
        });

        slider.addEventListener('change', () => {
            // Re-render everything after slide release to ensure downstream changes propagate visually
            renderTasksPage();
        });
    });

    // Wire Edit/Delete buttons
    document.querySelectorAll('.edit-task-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            openTaskModal(id);
        });
    });

    document.querySelectorAll('.delete-task-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            if (confirm("Are you sure you want to delete this task? All dependent connections will be disconnected.")) {
                // Remove task
                state.tasks = state.tasks.filter(t => t.id !== id);
                // Remove it from other tasks' dependencies
                state.tasks.forEach(t => {
                    if (t.dependencies) {
                        t.dependencies = t.dependencies.filter(depId => depId !== id);
                    }
                });
                // Recalculate
                const results = runConsequenceEngine(state.tasks);
                state.tasks = results.tasks;
                state.metrics = results.metrics;
                
                if (selectedSimulatorTaskId === id) {
                    selectedSimulatorTaskId = null;
                }
                
                renderTopbarBadges();
                renderTasksPage();
            }
        });
    });

    // Render Side Simulator Panel
    renderSimulatorPanel(selectedSimulatorTaskId);
    updateIcons();
}

/**
 * Render Task Simulator side panel detailing cascading paths
 */
function renderSimulatorPanel(taskId) {
    const panel = document.getElementById('simulatorPanel');
    if (!taskId) {
        panel.innerHTML = `
            <div class="empty-state">
                <i data-lucide="mouse-pointer-click"></i>
                <p>Click any task in the list to investigate its direct scheduling dependencies and cascading pathways.</p>
            </div>
        `;
        updateIcons();
        return;
    }

    const state = window.appState;
    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);
    const task = activeTasks.find(t => t.id === taskId);

    if (!task) {
        selectedSimulatorTaskId = null;
        panel.innerHTML = `
            <div class="empty-state">
                <i data-lucide="alert-triangle"></i>
                <p>Selected task could not be loaded.</p>
            </div>
        `;
        updateIcons();
        return;
    }

    // Find what it depends on
    const dependencies = activeTasks.filter(t => task.dependencies && task.dependencies.includes(t.id));
    
    // Find what depends on IT (downstream)
    const downstream = activeTasks.filter(t => t.dependencies && t.dependencies.includes(task.id));
    
    // Find cascading ripple path (tasks pushed back in calculatedStartDate due to this task's delay)
    const cascadingRipple = activeTasks.filter(t => t.affectedBy.includes(task.id));

    let html = `
        <div style="margin-bottom:16px;">
            <div style="font-size:11px;color:var(--color-brand);text-transform:uppercase;font-weight:700;letter-spacing:0.5px;">Task Diagnostics</div>
            <h4 style="font-size:18px;margin-top:2px;font-weight:700;">${task.name}</h4>
            <div style="font-size:12px;color:var(--color-text-subtle);margin-top:2px;">Managed by: <strong>${task.assignee}</strong> (${task.team} Team)</div>
        </div>

        <div class="sim-metric-row">
            <span class="sim-metric-label">Duration Impact</span>
            <span class="sim-metric-val">${task.originalDurationDays}d baseline ➔ ${task.durationDays}d current</span>
        </div>
        <div class="sim-metric-row">
            <span class="sim-metric-label">Assigned Delay</span>
            <span class="sim-metric-val ${task.delayDays > 0 ? 'text-warning' : ''}">${task.delayDays} days</span>
        </div>
        <div class="sim-metric-row">
            <span class="sim-metric-label">Downstream Impact</span>
            <span class="sim-metric-val ${task.downstreamDelaysCount > 0 ? 'text-danger' : ''}">${task.downstreamDelaysCount} tasks pushed</span>
        </div>

        <div class="divider" style="height:1px;background:var(--color-border);margin:16px 0;"></div>

        <div style="margin-bottom:12px;">
            <span style="font-size:12px;font-weight:700;color:var(--color-text-muted);">Direct Upstream Blockers (${dependencies.length})</span>
            <div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;">
                ${dependencies.length === 0 ? '<span class="small text-muted">No upstream constraints.</span>' : 
                  dependencies.map(d => `
                    <div class="d-flex align-items-center justify-between" style="font-size:11px;background:#f8fafc;padding:6px;border-radius:4px;">
                        <span>${d.name.substring(0, 26)}...</span>
                        <strong class="${d.isDelayed ? 'text-warning' : 'text-success'}">${d.isDelayed ? `+${d.delayDays}d` : 'On Time'}</strong>
                    </div>
                  `).join("")
                }
            </div>
        </div>

        <div style="margin-bottom:16px;">
            <span style="font-size:12px;font-weight:700;color:var(--color-text-muted);">Cascading Delay Path (${cascadingRipple.length})</span>
            <div class="ripple-path-tree">
                <div class="ripple-path-node delayed-root">
                    <div class="ripple-node-header">
                        <strong>[ROOT] ${task.name.substring(0, 22)}...</strong>
                        <span>+${task.delayDays}d</span>
                    </div>
                    <span style="font-size:10px;color:var(--color-text-muted);">${task.team} team slippage</span>
                </div>
                
                ${cascadingRipple.length === 0 ? '<div class="small text-muted" style="padding-left:12px;font-style:italic;margin-top:6px;">Slippage does not push downstream tasks.</div>' : 
                  cascadingRipple.map(node => {
                      const pushDays = DateUtils.diffDays(node.startDate, node.calculatedStartDate);
                      return `
                        <div class="ripple-path-node delayed-downstream">
                            <div class="ripple-node-header">
                                <strong>${node.name.substring(0, 22)}...</strong>
                                <span>Pushed +${pushDays}d</span>
                            </div>
                            <div class="d-flex justify-between" style="font-size:10px;color:var(--color-text-muted);margin-top:2px;">
                                <span>Team: ${node.team}</span>
                                <span>New End: ${node.calculatedEndDate}</span>
                            </div>
                        </div>
                      `;
                  }).join("")
                }
            </div>
        </div>
    `;

    panel.innerHTML = html;
    updateIcons();
}

/**
 * Page 3: Focus Defender Calendar Page
 */
const CALENDAR_STATE = {
    currentYear: 2026,
    currentMonth: 9, // October (0-indexed)
};

function renderCalendarPage() {
    const state = window.appState;
    const analysis = state.focusAnalysis;

    // Update Header Score
    const calFocusMetric = document.getElementById('calFocusMetric');
    calFocusMetric.textContent = `Focus Level Index: ${analysis.focusScore}/100`;
    if (analysis.focusScore >= 80) {
        calFocusMetric.style.backgroundColor = "var(--color-success-light)";
        calFocusMetric.style.color = "var(--color-success)";
    } else if (analysis.focusScore >= 60) {
        calFocusMetric.style.backgroundColor = "var(--color-warning-light)";
        calFocusMetric.style.color = "var(--color-warning)";
    } else {
        calFocusMetric.style.backgroundColor = "var(--color-danger-light)";
        calFocusMetric.style.color = "var(--color-danger)";
    }

    // Circular progress update
    const calFocusPercentage = document.getElementById('calFocusPercentage');
    const calFocusCircle = document.getElementById('calFocusCircle');
    const svgChart = document.querySelector('.circular-chart');
    
    calFocusPercentage.textContent = `${analysis.focusScore}%`;
    // stroke-dasharray format: val, 100
    calFocusCircle.setAttribute('stroke-dasharray', `${analysis.focusScore}, 100`);

    svgChart.className = "circular-chart";
    if (analysis.focusScore < 60) {
        svgChart.classList.add("danger-level");
    } else if (analysis.focusScore < 80) {
        svgChart.classList.add("warning-level");
    }

    // Render Calendar Month & Year text
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    document.getElementById('calendarMonthYear').textContent = `${months[CALENDAR_STATE.currentMonth]} ${CALENDAR_STATE.currentYear}`;

    // Render calendar days grid
    const daysGrid = document.getElementById('calendarDaysGrid');
    daysGrid.innerHTML = "";

    // Month details
    const firstDayIndex = new Date(CALENDAR_STATE.currentYear, CALENDAR_STATE.currentMonth, 1).getDay();
    const totalDays = new Date(CALENDAR_STATE.currentYear, CALENDAR_STATE.currentMonth + 1, 0).getDate();
    const prevMonthTotalDays = new Date(CALENDAR_STATE.currentYear, CALENDAR_STATE.currentMonth, 0).getDate();

    // Render Previous Month's trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
        const dayCell = document.createElement('div');
        dayCell.className = "calendar-day-cell other-month";
        dayCell.innerHTML = `<span class="calendar-day-number">${prevMonthTotalDays - i}</span>`;
        daysGrid.appendChild(dayCell);
    }

    // Render Active Month's days
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
        const dateStr = `${CALENDAR_STATE.currentYear}-${String(CALENDAR_STATE.currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        const dayDate = new Date(dateStr);
        const dayOfWeek = dayDate.getDay(); // 0 = Sunday, 1 = Monday, etc.

        // Determine if overloaded (meetings > 180 min, Monday-Friday)
        let isOverloaded = false;
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
            // Find meetings on this day of week
            const dailyMeetingMin = state.meetings
                .filter(m => !m.declined && m.dayOfWeek === (dayOfWeek - 1))
                .reduce((sum, m) => sum + m.durationMinutes, 0);

            // Seed meetings specifically on Oct 6 (Tue) and Oct 7 (Wed) for visual punch
            let extraMin = 0;
            if (CALENDAR_STATE.currentMonth === 9 && CALENDAR_STATE.currentYear === 2026) {
                if (dayNum === 6 && !state.meetings.find(m => m.id === 'oneoff-sec')?.declined) extraMin += 120;
                if (dayNum === 7 && !state.meetings.find(m => m.id === 'oneoff-bud')?.declined) extraMin += 90;
            }

            if ((dailyMeetingMin + extraMin) > 180) {
                isOverloaded = true;
            }
        }

        const dayCell = document.createElement('div');
        dayCell.className = `calendar-day-cell ${isOverloaded ? 'overloaded' : ''}`;
        
        // Highlight Oct 5 as current day for baseline dashboard sync
        if (CALENDAR_STATE.currentMonth === 9 && CALENDAR_STATE.currentYear === 2026 && dayNum === 5) {
            dayCell.classList.add('current-day');
        }

        dayCell.innerHTML = `<span class="calendar-day-number">${dayNum}</span>`;

        // Gather events (Tasks, Meetings, Focus Blocks) on this date
        const eventsContainer = document.createElement('div');
        eventsContainer.className = "calendar-events-container";

        // 1. Check Tasks landing on this date (start date <= date <= end date)
        const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);
        activeTasks.forEach(task => {
            if (dateStr >= task.calculatedStartDate && dateStr <= task.calculatedEndDate) {
                const ev = document.createElement('div');
                ev.className = "cal-event task";
                ev.textContent = task.name;
                ev.title = `Task: ${task.name} (${task.team})\nSchedule: ${task.calculatedStartDate} to ${task.calculatedEndDate}`;
                ev.addEventListener('click', () => {
                    selectedSimulatorTaskId = task.id;
                    navigateToPage('tasks');
                });
                eventsContainer.appendChild(ev);
            }
        });

        // 2. Check weekly recurring meetings and special meetings
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
            const weekdayIndex = dayOfWeek - 1; // 0 = Mon, ..., 4 = Fri
            state.meetings.forEach(meet => {
                let showMeeting = false;
                
                if (meet.dayOfWeek === weekdayIndex) {
                    if (meet.isRecurring) {
                        showMeeting = true;
                    } else if (CALENDAR_STATE.currentMonth === 9 && CALENDAR_STATE.currentYear === 2026) {
                        // Check specific date matches for one-offs
                        if (meet.id === 'oneoff-sec' && dayNum === 6) showMeeting = true;
                        if (meet.id === 'oneoff-bud' && dayNum === 7) showMeeting = true;
                        if (meet.id === 'oneoff-ho' && dayNum === 15) showMeeting = true;
                    }
                }

                if (showMeeting && !meet.declined) {
                    const ev = document.createElement('div');
                    ev.className = "cal-event meeting";
                    ev.textContent = `${meet.time} ${meet.title}`;
                    ev.title = `Meeting: ${meet.title}\nTime: ${meet.time} (${meet.durationMinutes} mins)`;
                    eventsContainer.appendChild(ev);
                }
            });
        }

        // 3. Check Scheduled Focus Blocks
        state.focusBlocks.forEach(fb => {
            let showBlock = false;
            if (fb.dayOfWeek === (dayOfWeek - 1)) {
                if (fb.recurring) {
                    showBlock = true;
                } else if (CALENDAR_STATE.currentMonth === 9 && CALENDAR_STATE.currentYear === 2026 && fb.dayNum === dayNum) {
                    showBlock = true;
                }
            }

            if (showBlock) {
                const ev = document.createElement('div');
                ev.className = "cal-event focus-block";
                ev.textContent = `🛡️ ${fb.timeSlot} Focus Block`;
                ev.title = "Focus Time: Guarded schedule segment.";
                eventsContainer.appendChild(ev);
            }
        });

        dayCell.appendChild(eventsContainer);
        daysGrid.appendChild(dayCell);
    }

    // Render Next Month's leading days
    const totalGridCells = firstDayIndex + totalDays;
    const remainingCells = 35 - (totalGridCells % 35);
    if (remainingCells < 35) {
        for (let i = 1; i <= remainingCells; i++) {
            const dayCell = document.createElement('div');
            dayCell.className = "calendar-day-cell other-month";
            dayCell.innerHTML = `<span class="calendar-day-number">${i}</span>`;
            daysGrid.appendChild(dayCell);
        }
    }

    // Render Defense Strategy recommendations
    const focusRecsList = document.getElementById('focusRecList');
    focusRecsList.innerHTML = "";

    if (analysis.recommendations.length === 0) {
        focusRecsList.innerHTML = `
            <div class="empty-state" style="padding:10px;">
                <p style="font-size:12px;">Recommended blocks scheduled. Team calendars are protected.</p>
            </div>
        `;
    } else {
        analysis.recommendations.forEach(rec => {
            const card = document.createElement('div');
            card.className = "focus-rec-card";
            
            // Map dayName to specific date in October 2026
            let dateNum = 5; // Monday Oct 5
            if (rec.dayOfWeek === 1) dateNum = 6;
            else if (rec.dayOfWeek === 2) dateNum = 7;
            else if (rec.dayOfWeek === 3) dateNum = 8;
            else if (rec.dayOfWeek === 4) dateNum = 9;

            card.innerHTML = `
                <div class="focus-rec-meta">Suggested Intervention</div>
                <div class="focus-rec-title">${rec.dayName} Focus Window (${rec.potentialHours}h)</div>
                <div class="focus-rec-desc">${rec.reason}</div>
                <button class="btn btn-primary btn-sm block-book-btn" data-day="${rec.dayOfWeek}" data-slot="${rec.timeSlot}" data-num="${dateNum}">
                    Lock Focus Block
                </button>
            `;
            
            // Add click event for locking block
            card.querySelector('.block-book-btn').addEventListener('click', () => {
                state.focusBlocks.push({
                    id: `block-${Date.now()}`,
                    dayOfWeek: rec.dayOfWeek,
                    dayNum: dateNum,
                    timeSlot: rec.timeSlot,
                    recurring: false
                });

                // Recompute focus analyzer
                state.focusAnalysis = analyzeFocusTime(state.meetings, state.focusBlocks);
                
                // Re-render
                renderTopbarBadges();
                renderCalendarPage();
            });

            focusRecsList.appendChild(card);
        });
    }

    // Render Meeting Pruner
    const prunerList = document.getElementById('declineMeetingsList');
    prunerList.innerHTML = "";

    const declinable = state.meetings.filter(m => m.declinable && !m.declined);

    if (declinable.length === 0) {
        prunerList.innerHTML = `
            <div class="empty-state" style="padding:10px;">
                <p style="font-size:12px;">No pruning targets available.</p>
            </div>
        `;
    } else {
        declinable.forEach(meet => {
            const item = document.createElement('div');
            item.className = "meeting-pruner-item";
            item.innerHTML = `
                <div class="meeting-pruner-info">
                    <span class="meeting-pruner-title">${meet.title}</span>
                    <span class="meeting-pruner-meta">${meet.time} (${meet.durationMinutes}m)</span>
                </div>
                <button class="btn btn-outline btn-sm decline-btn" data-id="${meet.id}" style="padding:4px 8px;font-size:10px;color:var(--color-danger)">
                    Decline
                </button>
            `;

            item.querySelector('.decline-btn').addEventListener('click', () => {
                const meeting = state.meetings.find(m => m.id === meet.id);
                if (meeting) {
                    meeting.declined = true;
                    
                    // Recompute
                    state.focusAnalysis = analyzeFocusTime(state.meetings, state.focusBlocks);
                    
                    // Re-render
                    renderTopbarBadges();
                    renderCalendarPage();
                }
            });

            prunerList.appendChild(item);
        });
    }
}

/**
 * Handle navigation trigger from code
 */
function navigateToPage(pageId) {
    window.location.hash = pageId;
    const navItem = document.querySelector(`.sidebar-nav .nav-item[data-page="${pageId}"]`);
    if (navItem) {
        navItem.click();
    }
}

/**
 * Month navigation button events
 */
function initCalendarNavigation() {
    document.getElementById('prevMonthBtn').addEventListener('click', () => {
        CALENDAR_STATE.currentMonth--;
        if (CALENDAR_STATE.currentMonth < 0) {
            CALENDAR_STATE.currentMonth = 11;
            CALENDAR_STATE.currentYear--;
        }
        renderCalendarPage();
    });

    document.getElementById('nextMonthBtn').addEventListener('click', () => {
        CALENDAR_STATE.currentMonth++;
        if (CALENDAR_STATE.currentMonth > 11) {
            CALENDAR_STATE.currentMonth = 0;
            CALENDAR_STATE.currentYear++;
        }
        renderCalendarPage();
    });
}

/**
 * Page 4: Delay Detective & Analytics Page Rendering
 */
function renderAnalyticsPage() {
    const state = window.appState;
    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);

    // Filter milestones for root cause selector
    const milestones = activeTasks.filter(t => t.isMilestone);
    const selector = document.getElementById('detectiveTargetSelector');
    
    // Save current selection if still valid
    const currentSelectedId = selector.value;
    selector.innerHTML = "";

    milestones.forEach(m => {
        const option = document.createElement('option');
        option.value = m.id;
        option.textContent = m.name;
        selector.appendChild(option);
    });

    // Restore selected value if valid
    if (currentSelectedId && milestones.some(m => m.id === currentSelectedId)) {
        selector.value = currentSelectedId;
    }

    // Run Delay Detective on selected milestone
    const runAnalysis = () => {
        const targetId = selector.value;
        const container = document.getElementById('detectiveGraph');
        
        if (!targetId) {
            container.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="brain"></i>
                    <p>Select a key project milestone from the dropdown to run root-cause analysis.</p>
                </div>
            `;
            updateIcons();
            return;
        }

        const diagnostics = runDelayDetective(targetId, activeTasks);
        drawDetectiveTree(diagnostics);
    };

    selector.removeEventListener('change', runAnalysis);
    selector.addEventListener('change', runAnalysis);

    // Initial analysis trigger
    runAnalysis();

    // Render charts
    renderAnalyticsCharts();
}

/**
 * Draw Root Cause Tree diagram in CSS
 */
function drawDetectiveTree(diagnostic) {
    const container = document.getElementById('detectiveGraph');
    if (!diagnostic || !diagnostic.path || diagnostic.path.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i data-lucide="info"></i>
                <p>No timeline delays discovered for this milestone.</p>
            </div>
        `;
        updateIcons();
        return;
    }

    let html = `<div class="tree-flow">`;
    
    diagnostic.path.forEach((node, index) => {
        const isRoot = diagnostic.rootCause && node.id === diagnostic.rootCause.id;
        const isTarget = node.id === diagnostic.target.id;
        
        let nodeClass = "tree-node";
        if (isRoot) nodeClass += " bottleneck-root";
        else if (isTarget) nodeClass += " target-milestone";

        const delayText = node.isDelayed ? `${node.delayDays} days delay` : 'On Time';
        const delayClass = node.isDelayed ? 'text-warning' : 'text-muted';

        html += `
            <div class="tree-node-wrapper">
                <div class="${nodeClass}">
                    <div class="tree-node-title">${node.name}</div>
                    <div class="tree-node-meta">${node.team} • ${node.assignee}</div>
                    <div class="tree-node-delay">
                        <span>Status:</span>
                        <strong class="${delayClass}">${delayText}</strong>
                    </div>
                </div>
        `;

        if (index < diagnostic.path.length - 1) {
            html += `<div class="tree-connector impacted-connector"></div>`;
        }

        html += `</div>`;
    });

    html += `</div>`;

    // Diagnostic text
    html += `
        <div class="detective-explanation-card">
            <div class="detective-title">
                <i data-lucide="brain" style="color:var(--color-danger)"></i>
                <span>Delay Detective Diagnostics</span>
            </div>
            <div class="detective-text">${diagnostic.explanation}</div>
            
            ${diagnostic.rootCause && diagnostic.rootCause.isDelayed ? `
                <div class="d-flex justify-between align-items-center mt-3" style="border-top:1px solid var(--color-border);padding-top:12px;">
                    <div class="small text-muted">Suggested Action: Shift resources to resolve ${diagnostic.rootCause.team} workload.</div>
                    <button class="btn btn-outline btn-sm resolve-btn" data-id="${diagnostic.rootCause.id}">
                        Fix Root Delay
                    </button>
                </div>
            ` : ''}
        </div>
    `;

    container.innerHTML = html;

    // Connect Fix Delay Action button
    const resolveBtn = container.querySelector('.resolve-btn');
    if (resolveBtn) {
        resolveBtn.addEventListener('click', () => {
            const taskId = resolveBtn.getAttribute('data-id');
            const state = window.appState;
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                // Reset duration to baseline
                task.durationDays = task.originalDurationDays;
                
                // Recalculate
                const results = runConsequenceEngine(state.tasks);
                state.tasks = results.tasks;
                state.metrics = results.metrics;

                // Re-render
                renderTopbarBadges();
                renderAnalyticsPage();
            }
        });
    }

    updateIcons();
}

/**
 * Render Team Delay & Downstream Risk distribution using Chart.js
 */
function renderAnalyticsCharts() {
    const state = window.appState;
    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);

    // Chart 1: Team Delay (Horizontal Bars)
    const teamDelays = {};
    activeTasks.forEach(task => {
        if (!teamDelays[task.team]) teamDelays[task.team] = 0;
        teamDelays[task.team] += task.delayDays;
    });

    const teamLabels = Object.keys(teamDelays);
    const teamData = Object.values(teamDelays);

    const teamCtx = document.getElementById('teamDelayChart').getContext('2d');
    if (teamChartInstance) teamChartInstance.destroy();

    teamChartInstance = new Chart(teamCtx, {
        type: 'bar',
        data: {
            labels: teamLabels,
            datasets: [{
                label: 'Cumulative Delay (Days)',
                data: teamData,
                backgroundColor: 'rgba(79, 70, 229, 0.75)',
                borderColor: '#4f46e5',
                borderWidth: 1.5,
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: '#f1f5f9' },
                    ticks: { color: '#64748b', font: { family: 'Inter', size: 10 } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#0f172a', font: { family: 'Inter', size: 11, weight: '500' } }
                }
            }
        }
    });

    // Chart 2: Risk Distribution (Doughnut Chart)
    let lowCount = 0;
    let medCount = 0;
    let critCount = 0;

    activeTasks.forEach(task => {
        if (task.downstreamDelaysCount > 2) critCount++;
        else if (task.downstreamDelaysCount > 0) medCount++;
        else lowCount++;
    });

    const riskCtx = document.getElementById('riskDistributionChart').getContext('2d');
    if (riskChartInstance) riskChartInstance.destroy();

    riskChartInstance = new Chart(riskCtx, {
        type: 'doughnut',
        data: {
            labels: ['Low / Absorbed', 'Medium (1-2 affected)', 'Critical (>2 affected)'],
            datasets: [{
                data: [lowCount, medCount, critCount],
                backgroundColor: [
                    '#e2e8f0', // slate-200
                    '#f59e0b', // amber-500
                    '#e11d48'  // rose-600
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12,
                        padding: 14,
                        color: '#475569',
                        font: { family: 'Inter', size: 11 }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

/**
 * Task Creation & Editing Modal Logic
 */
function initModal() {
    const modal = document.getElementById('taskModal');
    const closeBtn = document.getElementById('modalCloseBtn');
    const cancelBtn = document.getElementById('btnCancelTask');
    const form = document.getElementById('taskForm');
    const depSelect = document.getElementById('taskDependencies');

    function closeModal() {
        modal.classList.remove('active');
    }

    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    // Closes on clicking modal overlay
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Handle Form Submit
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const state = window.appState;
        
        const taskId = document.getElementById('modalTaskId').value;
        const name = document.getElementById('taskName').value;
        const team = document.getElementById('taskTeam').value;
        const assignee = document.getElementById('taskAssignee').value;
        const startDate = document.getElementById('taskStartDate').value;
        const durationDays = parseInt(document.getElementById('taskDuration').value);
        
        // Multi-select dependencies
        const selectedDeps = Array.from(depSelect.selectedOptions).map(opt => opt.value);

        if (taskId) {
            // Edit existing task
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                task.name = name;
                task.team = team;
                task.assignee = assignee;
                task.startDate = startDate;
                task.durationDays = durationDays;
                task.originalDurationDays = durationDays;
                task.dependencies = selectedDeps;
            }
        } else {
            // Create new task
            const newTask = {
                id: `task-${Date.now()}`,
                projectId: state.currentProjectId,
                name,
                team,
                assignee,
                startDate,
                durationDays,
                originalDurationDays: durationDays,
                dependencies: selectedDeps,
                isMilestone: false
            };
            state.tasks.push(newTask);
        }

        // Recalculate
        const results = runConsequenceEngine(state.tasks);
        state.tasks = results.tasks;
        state.metrics = results.metrics;

        // Reset & Refresh UI
        closeModal();
        renderTopbarBadges();
        
        const hash = window.location.hash.substring(1);
        if (hash === 'tasks') renderTasksPage();
        else if (hash === 'calendar') renderCalendarPage();
        else if (hash === 'analytics') renderAnalyticsPage();
        else renderDashboardPage();
    });
}

function openTaskModal(taskId = null) {
    const modal = document.getElementById('taskModal');
    const form = document.getElementById('taskForm');
    const modalTitle = document.getElementById('modalTitle');
    const depSelect = document.getElementById('taskDependencies');
    const state = window.appState;
    const activeTasks = state.tasks.filter(t => t.projectId === state.currentProjectId);

    form.reset();
    depSelect.innerHTML = "";

    // Fill Dependency options (filter out the editing task itself to prevent self-dependencies)
    activeTasks.forEach(task => {
        if (!taskId || task.id !== taskId) {
            const opt = document.createElement('option');
            opt.value = task.id;
            opt.textContent = `${task.name} (${task.team})`;
            depSelect.appendChild(opt);
        }
    });

    if (taskId) {
        // Mode: Edit
        modalTitle.textContent = "Edit Task Parameters";
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            document.getElementById('modalTaskId').value = task.id;
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskTeam').value = task.team;
            document.getElementById('taskAssignee').value = task.assignee;
            document.getElementById('taskStartDate').value = task.startDate;
            document.getElementById('taskDuration').value = task.originalDurationDays;

            // Pre-select dependencies
            if (task.dependencies) {
                Array.from(depSelect.options).forEach(opt => {
                    if (task.dependencies.includes(opt.value)) {
                        opt.selected = true;
                    }
                });
            }
        }
    } else {
        // Mode: Create
        modalTitle.textContent = "Schedule New Task Constraint";
        document.getElementById('modalTaskId').value = "";
        document.getElementById('taskStartDate').value = "2026-10-05"; // default template date
        document.getElementById('taskDuration').value = 5;
    }

    modal.classList.add('active');
}

/**
 * Bind quick click buttons
 */
function bindQuickButtons() {
    const btnQuick = document.getElementById('btnQuickAddTask');
    const btnAdd = document.getElementById('btnAddTask');
    
    if (btnQuick) btnQuick.addEventListener('click', () => openTaskModal());
    if (btnAdd) btnAdd.addEventListener('click', () => openTaskModal());
}
