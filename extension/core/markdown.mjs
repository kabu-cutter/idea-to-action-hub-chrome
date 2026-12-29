const exports={};
const normalize=p=>{const out=[];for(const s of p.replace(/\\/g,'/').split('/')){if(!s||s==='.')continue;if(s==='..'){out.pop()}else out.push(s)}return out};
const isAbsolute=p=>/^(?:[A-Za-z]:[\\/]|[\\/])/.test(p);
const dirname=p=>p.replace(/\\/g,'/').split('/').slice(0,-1).join('/')||'.';
const resolve=(...parts)=>{let path='';for(const p of parts)path=isAbsolute(p)?p:path+'/'+p;return '/'+normalize(path).join('/')};
const relative=(a,b)=>{a=normalize(a);b=normalize(b);while(a.length&&b.length&&a[0]===b[0]){a.shift();b.shift()}return [...a.map(()=> '..'),...b].join('/')};
const require=name=>{if(name==='node:path')return {isAbsolute,dirname,resolve,relative};throw Error('Node module unavailable: '+name)};
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.todayLabel = todayLabel;
exports.parseTask = parseTask;
exports.parseTaskBlock = parseTaskBlock;
exports.taskTitleContinuationEnd = taskTitleContinuationEnd;
exports.insertTaskMemo = insertTaskMemo;
exports.insertRelatedMemoLink = insertRelatedMemoLink;
exports.extractTaskMemoBody = extractTaskMemoBody;
exports.retainTaskMemoSummary = retainTaskMemoSummary;
exports.openTaskMemoField = openTaskMemoField;
exports.copyTaskTitleToMemo = copyTaskTitleToMemo;
exports.formatActivityEntries = formatActivityEntries;
exports.withLineEndings = withLineEndings;
exports.todayTaskLocations = todayTaskLocations;
exports.normalizeTasks = normalizeTasks;
exports.insertTasks = insertTasks;
exports.moveTaskBlock = moveTaskBlock;
exports.appendLog = appendLog;
exports.headingLevel = headingLevel;
const path = __importStar(require("node:path"));
function indentColumns(line) {
    const indent = /^[ \t\u3000]*/.exec(line)?.[0] ?? '';
    return [...indent].reduce((columns, character) => columns + (character === '\t' ? 4 : character === '　' ? 2 : 1), 0);
}
function todayLabel() {
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const weekday = ['日', '月', '火', '水', '木', '金', '土'][now.getDay()];
    return `${date} (${weekday})`;
}
function parseTask(line) {
    const match = /^([ \t]*[-*][ \t]+)\[([ xX])\][ \t]+(.+?)\s*$/.exec(line);
    if (!match)
        return undefined;
    return { raw: line, done: match[2].toLowerCase() === 'x', body: match[3] };
}
/** Read a task title split by Format TASKS; wrapped title lines are adjacent and indented. */
function parseTaskBlock(lines, taskLine) {
    const task = parseTask(lines[taskLine] ?? '');
    if (!task)
        return undefined;
    const end = taskTitleContinuationEnd(lines, taskLine);
    if (end === taskLine + 1)
        return task;
    const { title, suffix } = splitTaskMetadataSuffix(task.body);
    const continuation = lines.slice(taskLine + 1, end).map(line => {
        const taskIndent = (/^[ \t]*/.exec(task.raw)?.[0] ?? '').replace(/\t/g, '    ').length;
        return stripIndentColumns(line, taskIndent + 2).replace(/\s*<!--\s*idea-hub:wrapped\s*-->\s*$/i, '');
    }).join('');
    // Formatting keeps trailing schedule/sync metadata on the first physical
    // line for compatibility, so put it back after the reconstructed title.
    return { ...task, body: `${title}${continuation}${suffix}` };
}
function splitTaskMetadataSuffix(value) {
    let title = value;
    let suffix = '';
    const comments = /(?:\s*<!--[^>]*-->)+\s*$/.exec(title);
    if (comments) {
        suffix = comments[0];
        title = title.slice(0, title.length - suffix.length).replace(/[ \t]+$/, '');
    }
    const schedule = /(?:\s+@(?:[01]\d|2[0-3]):[0-5]\d(?:-(?:[01]\d|2[0-3]):[0-5]\d)?|\s+\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M(?:\s*[-–—]\s*\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M)?)$/i.exec(title);
    if (schedule) {
        suffix = schedule[0] + suffix;
        title = title.slice(0, title.length - schedule[0].length).replace(/[ \t]+$/, '');
    }
    return { title, suffix };
}
/** Index immediately after adjacent title continuation lines, before memo fields/paragraphs. */
function taskTitleContinuationEnd(lines, taskLine) {
    const task = parseTask(lines[taskLine] ?? '');
    if (!task)
        return taskLine + 1;
    const firstContinuation = lines[taskLine + 1] ?? '';
    const wrapped = /<!--\s*idea-hub:wrapped\s*-->/i.test(task.raw)
        || /<!--\s*idea-hub:wrapped\s*-->\s*$/i.test(firstContinuation);
    if (!wrapped)
        return taskLine + 1;
    let end = taskLine + 1;
    while (end < lines.length) {
        const line = lines[end];
        if (!line.trim() || parseTask(line) || headingLevel(line) > 0 || /^\s*(?:メモ|関連メモ|資料)[:：]/.test(line))
            break;
        end++;
    }
    return end;
}
function stripIndentColumns(line, columns) {
    const prefix = /^[ \t]*/.exec(line)?.[0] ?? '';
    let consumed = 0;
    let chars = 0;
    while (chars < prefix.length && consumed < columns) {
        consumed += prefix[chars] === '\t' ? 4 : 1;
        chars++;
    }
    return line.slice(chars);
}
function insertTaskMemo(text, taskLine, memo) {
    const cleanMemo = memo.trim().replace(/[\r\n]+/g, ' ');
    if (!cleanMemo)
        return undefined;
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (taskLine < 0 || taskLine >= lines.length || !parseTask(lines[taskLine]))
        return undefined;
    let fence = '';
    const fenced = [];
    for (let i = 0; i < taskLine; i++) {
        const match = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        fenced[i] = Boolean(fence) || Boolean(match);
        if (match) {
            const marker = match[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
        }
    }
    if (fence || fenced[taskLine])
        return undefined;
    const indent = /^[ \t]*/.exec(lines[taskLine])?.[0] ?? '';
    const taskIndent = indent.replace(/\t/g, '    ').length;
    const bodyIndent = ' '.repeat(taskIndent + 2);
    const titleEnd = taskTitleContinuationEnd(lines, taskLine);
    let taskEnd = lines.length;
    for (let i = taskLine + 1; i < lines.length; i++) {
        const match = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        fenced[i] = Boolean(fence) || Boolean(match);
        if (match) {
            const marker = match[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fenced[i])
            continue;
        if (parseTask(lines[i]) || headingLevel(lines[i]) > 0) {
            taskEnd = i;
            break;
        }
        if (lines[i].trim() && (lines[i].match(/^[ \t]*/)?.[0] ?? '').replace(/\t/g, '    ').length <= taskIndent) {
            taskEnd = i;
            break;
        }
    }
    let label = -1;
    for (let i = taskLine + 1; i < taskEnd; i++) {
        if (!fenced[i] && /^[ \t]+メモ[:：]\s*$/.test(lines[i])) {
            label = i;
            break;
        }
    }
    if (label < 0) {
        let insertAt = titleEnd;
        const hasBlank = insertAt < lines.length && !lines[insertAt].trim();
        if (hasBlank)
            insertAt++;
        lines.splice(insertAt, 0, ...(hasBlank ? [] : ['']), `${indent}  メモ：`, `${bodyIndent}${cleanMemo}`);
    }
    else {
        if (label === taskLine + 1) {
            lines.splice(label, 0, '');
            label++;
            taskEnd++;
        }
        let bodyEnd = taskEnd;
        for (let i = label + 1; i < taskEnd; i++) {
            if (fenced[i])
                continue;
            if (/^[ \t]+(?:関連メモ|資料)[:：]/.test(lines[i])) {
                bodyEnd = i;
                break;
            }
            if (lines[i].trim() && (lines[i].match(/^[ \t]*/)?.[0] ?? '').replace(/\t/g, '    ').length <= taskIndent) {
                bodyEnd = i;
                break;
            }
        }
        while (bodyEnd > label + 1 && !lines[bodyEnd - 1].trim())
            bodyEnd--;
        lines.splice(bodyEnd, 0, `${bodyIndent}${cleanMemo}`);
    }
    return lines.join('\n');
}
function insertRelatedMemoLink(text, taskLine, label, target) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const task = parseTask(lines[taskLine] ?? '');
    if (!task)
        return undefined;
    const taskIndent = indentColumns(lines[taskLine]);
    let blockEnd = taskLine + 1;
    for (; blockEnd < lines.length; blockEnd++) {
        const line = lines[blockEnd];
        if (parseTask(line))
            break;
        if (/^\s*#{1,6}\s/.test(line) && !/^\s{1,}\S/.test(line))
            break;
        const indent = indentColumns(line);
        if (line.trim() && indent <= taskIndent)
            break;
    }
    let insertAt = blockEnd;
    while (insertAt > taskLine + 1 && !lines[insertAt - 1].trim())
        insertAt--;
    const details = lines.slice(taskLine + 1, blockEnd);
    if (details.some(line => /^[ \t]+(?:関連メモ|資料)[:：]/.test(line) && line.trimEnd().endsWith(`](${target})`)))
        return text;
    const hasMemoField = details.some(line => /^[ \t]+メモ[:：]\s*$/.test(line));
    const prefix = `${' '.repeat(taskIndent)}  `;
    const addition = hasMemoField
        ? [`${prefix}関連メモ: [${label}](${target})`]
        : [`${prefix}メモ：`, `${' '.repeat(taskIndent + 2)}`, `${prefix}関連メモ: [${label}](${target})`];
    lines.splice(insertAt, 0, ...addition);
    return lines.join('\n');
}
function extractTaskMemoBody(text, taskLine) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const task = parseTask(lines[taskLine] ?? '');
    if (!task)
        return '';
    const taskIndent = indentColumns(lines[taskLine]);
    let taskEnd = lines.length;
    let fence = '';
    for (let i = taskLine + 1; i < lines.length; i++) {
        const line = lines[i];
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        if (parseTask(line) || headingLevel(line) > 0) {
            taskEnd = i;
            break;
        }
        const indent = indentColumns(line);
        if (line.trim() && indent <= taskIndent) {
            taskEnd = i;
            break;
        }
    }
    let memoLine = -1;
    let inlineBody = '';
    fence = '';
    for (let i = taskTitleContinuationEnd(lines, taskLine); i < taskEnd; i++) {
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        const field = /^[ \t]+メモ[:：](?:[ \t]*(.*))?$/.exec(lines[i]);
        if (field) {
            memoLine = i;
            inlineBody = field[1] ?? '';
            break;
        }
    }
    if (memoLine < 0)
        return '';
    const body = inlineBody ? [inlineBody] : [];
    fence = '';
    for (let i = memoLine + 1; i < taskEnd; i++) {
        const line = lines[i];
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
        if (fenceMatch) {
            if (line.trim())
                body.push(line.replace(/^[ \t\u3000]+/, ''));
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence) {
            body.push(line.replace(/^[ \t\u3000]+/, ''));
            continue;
        }
        if (/^[ \t]+(?:関連メモ|資料)[:：]/.test(line))
            break;
        const indent = indentColumns(line);
        if (line.trim() && indent <= taskIndent)
            break;
        body.push(line.replace(/^[ \t\u3000]+/, ''));
    }
    while (body.length && !body[0].trim())
        body.shift();
    while (body.length && !body[body.length - 1].trim())
        body.pop();
    return body.join('\n');
}
function retainTaskMemoSummary(text, taskLine, summary) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const task = parseTask(lines[taskLine] ?? '');
    if (!task)
        return undefined;
    const taskIndent = indentColumns(lines[taskLine]);
    let taskEnd = lines.length;
    let fence = '';
    for (let i = taskLine + 1; i < lines.length; i++) {
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        if (parseTask(lines[i]) || headingLevel(lines[i]) > 0) {
            taskEnd = i;
            break;
        }
        const indent = indentColumns(lines[i]);
        if (lines[i].trim() && indent <= taskIndent) {
            taskEnd = i;
            break;
        }
    }
    let memoLine = -1;
    let labelPrefix = '';
    fence = '';
    for (let i = taskTitleContinuationEnd(lines, taskLine); i < taskEnd; i++) {
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        const field = /^([ \t]+)メモ[:：](?:[ \t]*(.*))?$/.exec(lines[i]);
        if (field) {
            memoLine = i;
            labelPrefix = field[1];
            break;
        }
    }
    if (memoLine < 0)
        return text;
    let memoEnd = taskEnd;
    fence = '';
    for (let i = memoLine + 1; i < taskEnd; i++) {
        const line = lines[i];
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        if (/^[ \t]+(?:関連メモ|資料)[:：]/.test(line)) {
            memoEnd = i;
            break;
        }
        const indent = indentColumns(line);
        if (line.trim() && indent <= taskIndent) {
            memoEnd = i;
            break;
        }
    }
    const cleanSummary = summary.trim().replace(/[\r\n]+/g, ' ');
    if (!cleanSummary)
        return text;
    lines[memoLine] = `${labelPrefix}メモ：`;
    lines.splice(memoLine + 1, memoEnd - memoLine - 1, `${' '.repeat(taskIndent + 2)}${cleanSummary}`);
    return lines.join('\n');
}
function openTaskMemoField(text, cursorLine) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (cursorLine < 0 || cursorLine >= lines.length)
        return undefined;
    const fenced = new Array(lines.length);
    let fence = '';
    for (let i = 0; i < lines.length; i++) {
        const match = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        fenced[i] = Boolean(fence) || Boolean(match);
        if (match) {
            const marker = match[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
        }
    }
    if (fenced[cursorLine])
        return undefined;
    let taskLine = -1;
    for (let i = cursorLine; i >= 0; i--) {
        if (fenced[i])
            continue;
        if (parseTask(lines[i])) {
            taskLine = i;
            break;
        }
        if (headingLevel(lines[i]) > 0)
            break;
    }
    if (taskLine < 0)
        return undefined;
    const taskPrefix = /^[ \t]*/.exec(lines[taskLine])?.[0] ?? '';
    const taskIndent = taskPrefix.replace(/\t/g, '    ').length;
    const titleEnd = taskTitleContinuationEnd(lines, taskLine);
    let taskEnd = lines.length;
    for (let i = taskLine + 1; i < lines.length; i++) {
        if (fenced[i])
            continue;
        if (parseTask(lines[i]) || headingLevel(lines[i]) > 0) {
            taskEnd = i;
            break;
        }
        if (lines[i].trim() && (lines[i].match(/^[ \t]*/)?.[0] ?? '').replace(/\t/g, '    ').length <= taskIndent) {
            taskEnd = i;
            break;
        }
    }
    if (cursorLine >= taskEnd)
        return undefined;
    let label = -1;
    for (let i = taskLine + 1; i < taskEnd; i++) {
        if (!fenced[i] && /^[ \t]+メモ[:：]\s*$/.test(lines[i])) {
            label = i;
            break;
        }
    }
    const bodyIndent = ' '.repeat(taskIndent + 2);
    if (label < 0) {
        let insertAt = titleEnd;
        const hasBlank = insertAt < lines.length && !lines[insertAt].trim();
        if (hasBlank)
            insertAt++;
        const prefixLines = hasBlank ? [] : [''];
        lines.splice(insertAt, 0, ...prefixLines, `${taskPrefix}  メモ：`, bodyIndent);
        return { text: lines.join('\n'), taskLine, cursorLine: insertAt + prefixLines.length + 1, cursorColumn: bodyIndent.length, changed: true };
    }
    let bodyEnd = taskEnd;
    for (let i = label + 1; i < taskEnd; i++) {
        if (fenced[i])
            continue;
        if (/^[ \t]+(?:関連メモ|資料)[:：]/.test(lines[i])) {
            bodyEnd = i;
            break;
        }
        if (lines[i].trim() && (lines[i].match(/^[ \t]*/)?.[0] ?? '').replace(/\t/g, '    ').length <= taskIndent) {
            bodyEnd = i;
            break;
        }
    }
    const bodyLines = Array.from({ length: Math.max(0, bodyEnd - label - 1) }, (_, index) => label + 1 + index)
        .filter(index => !fenced[index] && lines[index].trim());
    if (bodyLines.length) {
        const last = bodyLines[bodyLines.length - 1];
        return { text, taskLine, cursorLine: last, cursorColumn: lines[last].length, changed: false };
    }
    while (bodyEnd > label + 1 && !lines[bodyEnd - 1].trim())
        bodyEnd--;
    lines.splice(bodyEnd, 0, bodyIndent);
    return { text: lines.join('\n'), taskLine, cursorLine: bodyEnd, cursorColumn: bodyIndent.length, changed: true };
}
/** Keep the first sentence in the task title and copy the full title into its memo. */
function copyTaskTitleToMemo(text, cursorLine) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (cursorLine < 0 || cursorLine >= lines.length)
        return undefined;
    const taskLine = findTaskLine(lines, cursorLine);
    if (taskLine < 0)
        return undefined;
    const task = parseTask(lines[taskLine]);
    const raw = lines[taskLine];
    const prefix = /^([ \t]*[-*][ \t]+\[[ xX]\][ \t]+)/.exec(raw)?.[0] ?? '';
    const { title, suffix } = splitTaskMetadataSuffix(parseTaskBlock(lines, taskLine)?.body ?? task.body);
    const boundary = /(?:[。！？]+|[.!?]+(?=\s|$))[」』”’]*/u.exec(title);
    if (!boundary)
        return openTaskMemoField(text, cursorLine);
    const firstEnd = boundary.index + boundary[0].length;
    const firstSentence = title.slice(0, firstEnd).trim();
    if (!title.slice(firstEnd).trim() && extractTaskMemoBody(text, taskLine).split('\n').some(line => line.trim() === title.trim())) {
        return openTaskMemoField(text, cursorLine);
    }
    const updated = [...lines];
    updated[taskLine] = `${prefix}${firstSentence}${suffix.replace(/[ \t]*<!--\s*idea-hub:wrapped\s*-->/gi, '')}`;
    const continuationEnd = taskTitleContinuationEnd(lines, taskLine);
    if (continuationEnd > taskLine + 1)
        updated.splice(taskLine + 1, continuationEnd - taskLine - 1);
    const memoText = insertTaskMemo(updated.join('\n'), taskLine, title.trim());
    if (memoText === undefined)
        return undefined;
    const opened = openTaskMemoField(memoText, taskLine);
    return opened ? { ...opened, changed: true } : undefined;
}
function findTaskLine(lines, cursorLine) {
    for (let line = cursorLine; line >= 0; line--) {
        if (parseTask(lines[line]))
            return line;
        if (headingLevel(lines[line]) > 0)
            break;
    }
    return -1;
}
function formatActivityEntries(text) {
    const normalized = text.replace(/\r\n?/g, '\n').trim();
    if (!normalized)
        return undefined;
    return normalized.split('\n').map((line, index) => `${index === 0 ? '- ' : '  '}${line}`);
}
function withLineEndings(text, newline) {
    return text.replace(/\r\n?/g, '\n').replace(/\n/g, newline);
}
function todayTaskLocations(source, today) {
    const lines = source.replace(/\r\n?/g, '\n').split('\n');
    const date = today.slice(0, 10);
    const dayHeadings = lines.flatMap((line, index) => /^##\s+/.test(line) && new RegExp(`^##\\s+${escapeRegExp(date)}(?:\\s|$)`).test(line) ? [index] : []);
    if (dayHeadings.length !== 1)
        return [];
    const dayStart = dayHeadings[0];
    let dayEnd = lines.length;
    for (let i = dayStart + 1; i < lines.length; i++)
        if (headingLevel(lines[i]) === 2) {
            dayEnd = i;
            break;
        }
    const sections = [];
    for (let i = dayStart + 1; i < dayEnd; i++) {
        if (lines[i].trim() !== '### 今日やる')
            continue;
        let end = dayEnd;
        for (let j = i + 1; j < dayEnd; j++)
            if (headingLevel(lines[j]) === 3) {
                end = j;
                break;
            }
        sections.push({ start: i + 1, end });
    }
    if (sections.length !== 1)
        return [];
    const tasks = [];
    let category = '';
    let fence = '';
    const section = sections[0];
    for (let i = section.start; i < section.end; i++) {
        const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(lines[i]);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence ? (fence === marker ? '' : fence) : marker;
            continue;
        }
        if (fence)
            continue;
        if (headingLevel(lines[i]) === 4) {
            category = lines[i].replace(/^####\s+/, '').trim();
            continue;
        }
        const task = parseTaskBlock(lines, i);
        if (!task)
            continue;
        tasks.push({
            line: i,
            text: task.body.replace(/\s*<!--\s*mery-calendar:[a-f0-9]+\s*-->/ig, '').trim(),
            category,
            done: task.done
        });
    }
    return tasks;
}
function normalizeTasks(input, sourcePath, destinationPath, sourceDocument) {
    const result = [];
    const references = new Map();
    for (const line of sourceDocument.replace(/\r\n?/g, '\n').split('\n')) {
        const definition = /^\s*\[([^\]]+)\]:\s*<?([^\s>]+)>?/.exec(line);
        if (definition)
            references.set(definition[1].toLowerCase(), definition[2]);
    }
    let missingReference = false;
    const toDestinationPath = (target) => {
        if (/^[a-z]+:\/\//i.test(target) || target.startsWith('#'))
            return target;
        const cleaned = target.replace(/%20/gi, ' ');
        const resolved = path.isAbsolute(cleaned) ? cleaned : path.resolve(path.dirname(sourcePath), cleaned);
        return path.relative(path.dirname(destinationPath), resolved).replace(/\\/g, '/').replace(/ /g, '%20');
    };
    const inputLines = input.replace(/\r\n?/g, '\n').split('\n');
    for (let i = 0; i < inputLines.length; i++) {
        const raw = inputLines[i];
        const line = raw.trim();
        if (!line || /^#{1,6}\s/.test(line) || /^-{3,}$/.test(line))
            continue;
        const task = parseTaskBlock(inputLines, i) ?? parseTask(line);
        const body = task ? task.body : line.replace(/^[-*]\s+/, '');
        const withLinks = body.replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (whole, label, reference) => {
            const target = references.get((reference || label).toLowerCase());
            if (!target) {
                missingReference = true;
                return whole;
            }
            return `[${label}](${toDestinationPath(target)})`;
        }).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_whole, label, target) => `[${label}](${toDestinationPath(target)})`);
        result.push(`- [${task?.done ? 'x' : ' '}] ${withLinks}`);
        if (task)
            i = taskTitleContinuationEnd(inputLines, i) - 1;
    }
    return missingReference ? undefined : result;
}
function insertTasks(text, today, category, additions) {
    let lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (!lines.some(line => /^#\s+TASKS\s*$/.test(line)))
        lines = ['# TASKS', '', ...lines];
    const dayHeading = `## ${today} 今日の作業`;
    const day = lines.indexOf(dayHeading);
    if (day < 0) {
        const section = [dayHeading, '', `### ${category}`, ...additions, ''];
        const title = lines.findIndex(line => /^#\s+TASKS\s*$/.test(line));
        lines.splice(title >= 0 ? title + 1 : 0, 0, '', ...section);
        return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    }
    const heading = `### ${category}`;
    let section = -1;
    let endDay = lines.length;
    for (let i = day + 1; i < lines.length; i++) {
        const level = headingLevel(lines[i]);
        if (level === 2) {
            endDay = i;
            break;
        }
        if (level === 3 && lines[i].replace(/^###\s+/, '').trim() === category && section < 0)
            section = i;
    }
    if (section < 0)
        lines.splice(endDay, 0, '', heading, ...additions);
    else {
        let end = endDay;
        for (let i = section + 1; i < endDay; i++)
            if (headingLevel(lines[i]) === 3) {
                end = i;
                break;
            }
        const existing = new Set(lines.slice(section + 1, end).map(line => line.trim()));
        const unique = [];
        for (const line of additions) {
            const key = line.trim();
            if (existing.has(key))
                continue;
            existing.add(key);
            unique.push(line);
        }
        if (unique.length)
            lines.splice(end, 0, ...unique);
    }
    return lines.join('\n');
}
function moveTaskBlock(text, cursorLine, selectionIsMultipleLines, category, today) {
    if (selectionIsMultipleLines)
        return { error: 'TASKS内の項目移動では、1つのTODO行を選択するか、その行にカーソルを置いてください。' };
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    let taskLine = cursorLine;
    while (taskLine >= 0 && !parseTask(lines[taskLine] ?? '')) {
        if (headingLevel(lines[taskLine] ?? '') > 0)
            break;
        taskLine--;
    }
    if (taskLine < 0 || !parseTask(lines[taskLine] ?? ''))
        return { error: 'TASKS内のTODO行、またはその直下にカーソルを置いてください。' };
    const indent = indentColumns(lines[taskLine]);
    let blockEnd = taskLine + 1;
    for (; blockEnd < lines.length; blockEnd++) {
        const line = lines[blockEnd];
        if (!line.trim())
            continue;
        if (headingLevel(line) > 0)
            break;
        const lineIndent = indentColumns(line);
        if (lineIndent <= indent)
            break;
    }
    const block = lines.slice(taskLine, blockEnd);
    let sourceCategory = '';
    let inToday = false;
    for (let i = taskLine - 1; i >= 0; i--) {
        const level = headingLevel(lines[i]);
        if (level === 2) {
            inToday = lines[i] === `## ${today} 今日の作業`;
            break;
        }
        if (level === 3 && !sourceCategory)
            sourceCategory = lines[i].replace(/^###\s+/, '').trim();
    }
    if (inToday && sourceCategory === category)
        return { text };
    lines.splice(taskLine, blockEnd - taskLine);
    return { text: insertTasks(lines.join('\n'), today, category, block) };
}
function appendLog(text, today, sectionName, entries) {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (!lines.some(line => /^#\s+LOG\s*$/.test(line)))
        lines.unshift('# LOG', '');
    const dayHeading = `## ${today} 作業ログ`;
    let day = lines.indexOf(dayHeading);
    if (day < 0)
        day = lines.indexOf(`## ${today}`);
    if (day < 0) {
        const title = lines.findIndex(line => /^#\s+LOG\s*$/.test(line));
        lines.splice(title >= 0 ? title + 1 : 0, 0, '', dayHeading, '', `### ${sectionName}`, ...entries, '');
        return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    }
    let endDay = lines.length;
    let section = -1;
    for (let i = day + 1; i < lines.length; i++) {
        const level = headingLevel(lines[i]);
        if (level === 2) {
            endDay = i;
            break;
        }
        if (level === 3 && lines[i].replace(/^###\s+/, '').trim() === sectionName)
            section = i;
    }
    if (section < 0)
        lines.splice(endDay, 0, '', `### ${sectionName}`, ...entries);
    else {
        let end = endDay;
        for (let i = section + 1; i < endDay; i++)
            if (headingLevel(lines[i]) === 3) {
                end = i;
                break;
            }
        while (end > section + 1 && !lines[end - 1].trim())
            end--;
        lines.splice(end, 0, ...entries);
    }
    return lines.join('\n');
}
function headingLevel(line) {
    const match = /^(#{1,6})\s+/.exec(line);
    return match ? match[1].length : 0;
}
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
//# sourceMappingURL=markdown.js.map
export default exports;
