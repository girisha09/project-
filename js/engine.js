/**
 * Calendar Consequence Engine - Analytical Algorithms
 */

// Helper: Date manipulation
const DateUtils = {
    parse(dateStr) {
        return new Date(dateStr);
    },
    format(date) {
        return date.toISOString().split('T')[0];
    },
    addDays(dateStr, days) {
        const d = new Date(dateStr);
        d.setDate(d.getDate() + parseInt(days));
        return this.format(d);
    },
    diffDays(dateStr1, dateStr2) {
        const d1 = new Date(dateStr1);
        const d2 = new Date(dateStr2);
        const diffTime = d2 - d1;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
};

/**
 * Consequence Engine: Propagates delays through the dependency DAG
 * @param {Array} tasks - Array of task objects
 * @returns {Object} - Propagated tasks and summary metrics
 */
function runConsequenceEngine(tasks) {
    // Clone tasks to avoid mutating source state during calculations
    const calculatedTasks = tasks.map(t => ({
        ...t,
        calculatedStartDate: t.startDate,
        calculatedEndDate: DateUtils.addDays(t.startDate, t.durationDays),
        delayDays: t.durationDays - t.originalDurationDays,
        isDelayed: t.durationDays > t.originalDurationDays,
        downstreamDelaysCount: 0,
        affectedBy: []
    }));

    // Build dependency map
    const taskMap = {};
    calculatedTasks.forEach(t => {
        taskMap[t.id] = t;
    });

    // Topological Sort of DAG to resolve dependencies in order
    // Using Kahn's Algorithm
    const inDegree = {};
    const adj = {};
    
    calculatedTasks.forEach(t => {
        inDegree[t.id] = 0;
        adj[t.id] = [];
    });

    calculatedTasks.forEach(t => {
        if (t.dependencies && t.dependencies.length > 0) {
            t.dependencies.forEach(depId => {
                if (adj[depId]) {
                    adj[depId].push(t.id);
                    inDegree[t.id]++;
                }
            });
        }
    });

    // Queue of nodes with no incoming dependencies
    const queue = [];
    calculatedTasks.forEach(t => {
        if (inDegree[t.id] === 0) {
            queue.push(t.id);
        }
    });

    const order = [];
    while (queue.length > 0) {
        const currId = queue.shift();
        order.push(currId);

        if (adj[currId]) {
            adj[currId].forEach(neighborId => {
                inDegree[neighborId]--;
                if (inDegree[neighborId] === 0) {
                    queue.push(neighborId);
                }
            });
        }
    }

    // If order length is less than tasks length, there is a cycle.
    // In that case, fallback to id order (or handle error, but let's avoid cycles on addition).
    const propagationOrder = order.length === calculatedTasks.length ? order : calculatedTasks.map(t => t.id);

    // Propagate schedules in topological order
    propagationOrder.forEach(taskId => {
        const task = taskMap[taskId];
        if (!task) return;

        // If task has dependencies, its start date is pushed by the latest end date of its dependencies
        if (task.dependencies && task.dependencies.length > 0) {
            let maxDependencyEndDate = null;
            let pushingDeps = [];

            task.dependencies.forEach(depId => {
                const depTask = taskMap[depId];
                if (depTask) {
                    const depEndDate = depTask.calculatedEndDate;
                    if (!maxDependencyEndDate || depEndDate > maxDependencyEndDate) {
                        maxDependencyEndDate = depEndDate;
                        pushingDeps = [depId];
                    } else if (depEndDate === maxDependencyEndDate) {
                        pushingDeps.push(depId);
                    }
                }
            });

            if (maxDependencyEndDate) {
                // If the latest dependency end date is later than the task's configured start date, push it
                if (maxDependencyEndDate > task.startDate) {
                    task.calculatedStartDate = maxDependencyEndDate;
                    task.calculatedEndDate = DateUtils.addDays(task.calculatedStartDate, task.durationDays);
                    
                    // Track source of delay
                    pushingDeps.forEach(depId => {
                        const dep = taskMap[depId];
                        if (dep) {
                            task.affectedBy.push(...dep.affectedBy);
                            if (dep.isDelayed || dep.affectedBy.length > 0) {
                                task.affectedBy.push(dep.id);
                            }
                        }
                    });
                    // Deduplicate
                    task.affectedBy = [...new Set(task.affectedBy)];
                }
            }
        }
        
        // Finalize end date
        task.calculatedEndDate = DateUtils.addDays(task.calculatedStartDate, task.durationDays);
    });

    // Assess downstream impact counts
    calculatedTasks.forEach(task => {
        if (task.durationDays > task.originalDurationDays) {
            // Find all downstream tasks that list this task's ID in their 'affectedBy'
            calculatedTasks.forEach(other => {
                if (other.affectedBy.includes(task.id)) {
                    task.downstreamDelaysCount++;
                }
            });
        }
    });

    // Calculate Global Metrics
    let totalDelayDays = 0;
    let criticalPathDelayed = false;
    let delayedTasksCount = 0;
    let teamsAffected = new Set();

    calculatedTasks.forEach(t => {
        if (t.durationDays > t.originalDurationDays) {
            delayedTasksCount++;
            teamsAffected.add(t.team);
        }
        
        // Find if a key milestone task is delayed
        if (t.isMilestone) {
            const originalEnd = DateUtils.addDays(t.startDate, t.originalDurationDays);
            const delay = DateUtils.diffDays(originalEnd, t.calculatedEndDate);
            if (delay > 0) {
                totalDelayDays = Math.max(totalDelayDays, delay);
                criticalPathDelayed = true;
            }
        }
    });

    // Calculate Risk Score (0-100)
    let riskScore = 0;
    if (delayedTasksCount > 0) {
        riskScore += delayedTasksCount * 8; // 8 pts per delayed task
        riskScore += totalDelayDays * 5;     // 5 pts per day of milestone delay
        if (criticalPathDelayed) riskScore += 20; // 20 pts if milestone is pushed
        
        // Scale factor based on team cross-over
        riskScore += (teamsAffected.size * 6);
    }
    riskScore = Math.min(100, Math.round(riskScore));

    return {
        tasks: calculatedTasks,
        metrics: {
            riskScore,
            totalDelayDays,
            delayedTasksCount,
            teamsAffectedCount: teamsAffected.size,
            teamsAffected: Array.from(teamsAffected),
            criticalPathDelayed
        }
    };
}

/**
 * Focus Time Defender - Calculates focus score and meeting metrics
 * @param {Array} meetings - Array of meeting objects for a week
 * @param {Array} focusBlocks - Array of scheduled focus block objects
 * @returns {Object} - Metrics and recommendations
 */
function analyzeFocusTime(meetings, focusBlocks = []) {
    // Total working hours in a standard week: 5 days * 8 hours = 40 hours
    const totalWorkingMinutes = 5 * 8 * 60; 
    let meetingMinutes = 0;
    
    // Group meetings by day of week (0 = Monday, ..., 4 = Friday)
    const dailyMeetingDurations = [0, 0, 0, 0, 0];
    const dailyMeetingsCount = [0, 0, 0, 0, 0];

    meetings.forEach(m => {
        if (!m.declined) {
            meetingMinutes += m.durationMinutes;
            dailyMeetingDurations[m.dayOfWeek] += m.durationMinutes;
            dailyMeetingsCount[m.dayOfWeek]++;
        }
    });

    // Deduct score for focus loss
    let score = 100;

    // 1. Meeting overhead (total hours)
    const meetingHours = meetingMinutes / 60;
    score -= (meetingHours * 1.5); // Deduct 1.5 pts per meeting hour

    // 2. Meeting-heavy days (> 3 hours / 180 mins of meetings)
    dailyMeetingDurations.forEach(dur => {
        if (dur > 180) {
            score -= 10; // Deduct 10 pts per overloaded day
        }
    });

    // 3. Context switching penalty (meetings spaced by 30 min gaps)
    // For simplicity, simulate fragmentation based on meetings count vs duration
    dailyMeetingsCount.forEach((count, idx) => {
        const dur = dailyMeetingDurations[idx];
        if (count >= 3 && dur < 240) {
            score -= 6; // High meeting count but spread out
        }
    });

    score = Math.max(15, Math.min(100, Math.round(score)));

    // Generate Recommended Focus Blocks
    // Scan standard 9-5 slots for gaps. Let's create visual recommendation items.
    const recommendations = [];
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    
    dailyMeetingDurations.forEach((dur, dayIdx) => {
        // If a day has less than 240 mins (4 hours) of meetings, suggest a Focus Block
        const freeMins = 480 - dur;
        const alreadyHasBlock = focusBlocks.some(fb => fb.dayOfWeek === dayIdx);
        
        if (freeMins >= 180 && !alreadyHasBlock && dailyMeetingsCount[dayIdx] < 4) {
            const hours = Math.round((freeMins / 60) * 10) / 10;
            recommendations.push({
                id: `rec-day-${dayIdx}`,
                dayOfWeek: dayIdx,
                dayName: days[dayIdx],
                potentialHours: Math.min(4, Math.floor(freeMins / 60)),
                reason: `Only ${dur} mins of meetings scheduled. High potential for uninterrupted work.`,
                timeSlot: "1:00 PM - 5:00 PM"
            });
        }
    });

    return {
        focusScore: score,
        meetingHours: Math.round(meetingHours * 10) / 10,
        meetingPercentage: Math.round((meetingMinutes / totalWorkingMinutes) * 100),
        dailyMeetingDurations,
        recommendations
    };
}

/**
 * Delay Detective - Traces back dependencies of a delayed milestone to find the root cause
 * @param {string} targetTaskId - The delayed task ID to investigate
 * @param {Array} calculatedTasks - Evaluated task array from consequence engine
 * @returns {Object} - Diagnostic report containing bottleneck path and root cause task
 */
function runDelayDetective(targetTaskId, calculatedTasks) {
    const taskMap = {};
    calculatedTasks.forEach(t => {
        taskMap[t.id] = t;
    });

    const target = taskMap[targetTaskId];
    if (!target) return null;

    const path = [];
    let current = target;
    let visited = new Set(); // Prevent infinite loops in case of cycle anomalies

    // Trace back the dependency chain contributing most to delay
    while (current && !visited.has(current.id)) {
        visited.add(current.id);
        path.unshift(current); // Push to front to form root -> target order

        if (!current.dependencies || current.dependencies.length === 0) {
            break;
        }

        // Find the dependency that finished the latest and pushes this task
        let criticalDependency = null;
        let latestEndDate = null;

        current.dependencies.forEach(depId => {
            const dep = taskMap[depId];
            if (dep) {
                // We care about dependencies that pushed the start of the current task
                // A dependency is on the critical delay path if it finished after the current task's configured start date
                const depEnd = dep.calculatedEndDate;
                if (!latestEndDate || depEnd > latestEndDate) {
                    latestEndDate = depEnd;
                    criticalDependency = dep;
                }
            }
        });

        // Move upstream if the critical dependency finished later than the start date
        // or if the task was forced to shift.
        if (criticalDependency && latestEndDate > current.startDate) {
            current = criticalDependency;
        } else {
            break;
        }
    }

    // Now, identify the "Patient Zero" (Root Cause) in the path
    // It is the task in the path that was manually delayed (durationDays > originalDurationDays)
    // and had the earliest cascading effect.
    let rootCause = null;
    for (let i = 0; i < path.length; i++) {
        const node = path[i];
        if (node.isDelayed) {
            rootCause = node;
            break;
        }
    }

    // Fallback if no task has manual delay but the project is delayed (e.g. initial scheduling squeeze)
    if (!rootCause && path.length > 0) {
        rootCause = path[0];
    }

    return {
        target,
        path,
        rootCause,
        explanation: generateDetectiveExplanation(path, rootCause, target)
    };
}

function generateDetectiveExplanation(path, rootCause, target) {
    if (!rootCause) {
        return "Timeline analysis suggests no active delays along this path. The schedule aligns with baseline expectations.";
    }

    if (rootCause.id === target.id) {
        return `The target milestone "${target.name}" is directly delayed due to its own slippage of ${target.delayDays} days. No upstream dependencies are blocking it.`;
    }

    const pathSteps = path.map(t => `"${t.name}" (${t.team})`).join(" ➔ ");
    const delayAmount = rootCause.delayDays;

    return `The root cause of the delay on "${target.name}" is a ${delayAmount}-day slippage in "${rootCause.name}" managed by the ${rootCause.team} team. ` +
           `This created a cascade along the path: ${pathSteps}. ` +
           `The downstream slip pushed "${target.name}"'s completion from its target schedule by ${DateUtils.diffDays(DateUtils.addDays(target.startDate, target.originalDurationDays), target.calculatedEndDate)} days.`;
}
