import markdown from './markdown.mjs';
const exports={}; const require=name=>{if(name==='./markdown')return markdown;throw Error(name)};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTodayStartTemplate = buildTodayStartTemplate;
const markdown_1 = require("./markdown");
const STANDARD_SECTIONS = ['今日やる', '次にやる', '後で', '置く', '確認が必要', 'メモ'];
/** Build today's start section from the latest earlier daily section without mutating the source. */
function buildTodayStartTemplate(source, today) {
    const lines = source.replace(/\r\n?/g, '\n').split('\n');
    const date = today.slice(0, 10);
    const heading = `## ${today} 今日の作業`;
    const existing = lines.findIndex(line => line.trim() === heading);
    if (existing >= 0) {
        return { text: source, headingLine: existing, alreadyExists: true, copiedCount: 0, sourceDate: '' };
    }
    let sourceStart = -1;
    let sourceDate = '';
    for (let i = 0; i < lines.length; i++) {
        const match = /^##\s+(\d{4}-\d{2}-\d{2})(?:\s+\([^)]*\))?\s+今日の作業\s*$/.exec(lines[i]);
        if (match && match[1] < date && match[1] >= sourceDate) {
            sourceStart = i;
            sourceDate = match[1];
        }
    }
    const blocks = sourceStart < 0 ? [] : collectBlocks(lines, sourceStart, sourceDate);
    const latest = latestVersions(blocks);
    const copied = latest.filter(block => !block.done);
    const bySection = new Map();
    for (const block of copied) {
        const list = bySection.get(block.section) ?? [];
        list.push(block);
        bySection.set(block.section, list);
    }
    const sectionNames = [...STANDARD_SECTIONS, ...Array.from(bySection.keys()).filter(name => !STANDARD_SECTIONS.includes(name))];
    const template = [heading, ''];
    for (const section of sectionNames) {
        template.push(`### ${section}`);
        const entries = bySection.get(section) ?? [];
        if (!entries.length) {
            template.push('- [ ] ', '');
            continue;
        }
        let category = '';
        for (const entry of entries) {
            if (entry.category && entry.category !== category) {
                category = entry.category;
                template.push(`#### ${category}`);
            }
            else if (!entry.category)
                category = '';
            template.push(...entry.lines);
        }
        template.push('');
    }
    template.push('---', '', '');
    const title = lines.findIndex(line => /^#\s+TASKS\s*$/.test(line));
    let headingLine = 0;
    let resultLines;
    if (title < 0) {
        resultLines = ['# TASKS', '', ...template, ...lines];
        headingLine = 2;
    }
    else {
        let insertAt = title + 1;
        while (insertAt < lines.length && !lines[insertAt].trim())
            insertAt++;
        resultLines = [...lines.slice(0, insertAt), '', ...template, ...lines.slice(insertAt)];
        headingLine = insertAt + 1;
    }
    return {
        text: resultLines.join('\n').replace(/\n{4,}/g, '\n\n\n'),
        headingLine,
        alreadyExists: false,
        copiedCount: copied.length,
        sourceDate
    };
}
function collectBlocks(lines, start, date) {
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i])) {
            end = i;
            break;
        }
    }
    const blocks = [];
    let section = '';
    let category = '';
    let pending = [];
    let done = false;
    const flush = () => {
        while (pending.length && !pending[pending.length - 1].trim())
            pending.pop();
        if (pending.length && section) {
            blocks.push({ section, category, done, lines: pending.slice(), key: taskKey(pending), order: blocks.length });
        }
        pending = [];
    };
    for (let i = start + 1; i < end; i++) {
        const line = lines[i];
        const sectionMatch = /^###\s+(.+?)\s*$/.exec(line);
        const categoryMatch = /^####(?!#)\s*(.+?)\s*$/.exec(line);
        if (sectionMatch || categoryMatch || /^---+\s*$/.test(line) || /^##\s/.test(line)) {
            flush();
            if (sectionMatch) {
                section = sectionMatch[1];
                category = '';
            }
            else if (categoryMatch)
                category = categoryMatch[1];
            continue;
        }
        const task = (0, markdown_1.parseTask)(line);
        if (task) {
            flush();
            done = task.done;
            pending = [cleanCopiedTask(line)];
        }
        else if (pending.length)
            pending.push(line);
    }
    flush();
    return blocks;
}
function latestVersions(blocks) {
    const result = [];
    for (const block of blocks) {
        const match = result.findIndex(previous => sameTaskKey(previous.key, block.key));
        if (match < 0)
            result.push(block);
        else
            result[match] = block;
    }
    return result.sort((a, b) => a.order - b.order);
}
function cleanCopiedTask(line) {
    return line.replace(/\s*<!--\s*mery-calendar:[a-f0-9]+\s*-->/ig, '')
        .replace(/\s+\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M(?:\s*[-–—]\s*\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M)?(?=\s*(?:<!--\s*mery-due:[^>]*-->\s*)?$)/i, '')
        .replace(/\s+@(?:[01]\d|2[0-3]):[0-5]\d(?:-(?:[01]\d|2[0-3]):[0-5]\d)?\s*$/, '')
        .replace(/^([ \t]*[-*][ \t]+)\[[xX]\]/, '$1[ ]');
}
function taskKey(lines) {
    const fullBody = (0, markdown_1.parseTaskBlock)(lines, 0)?.body ?? lines[0] ?? '';
    return fullBody
        .replace(/\s*<!--\s*mery-calendar:[a-f0-9]+\s*-->/ig, '')
        .replace(/\s*<!--\s*mery-due:[^>]*-->\s*/ig, ' ')
        .replace(/\s+\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M(?:\s*[-–—]\s*\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s+[AP]M)?\s*$/i, '')
        .replace(/\s+@(?:[01]\d|2[0-3]):[0-5]\d(?:-(?:[01]\d|2[0-3]):[0-5]\d)?\s*$/, '')
        .normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}
function sameTaskKey(left, right) {
    if (left === right)
        return true;
    const isExtension = (shortText, longText) => shortText.length >= 4 && shortText.length < longText.length
        && longText.startsWith(shortText) && /^[\s、，。:：;；\-–—([{【「『]/.test(longText[shortText.length]);
    return isExtension(left, right) || isExtension(right, left);
}
//# sourceMappingURL=todayTemplate.js.map
export default exports;
