/** Sorts the current window's tabs by URL
 * in alphabetical order and closes duplicates.
 *
 * @note Protocol counts: file:// < ftp:// < http:// < https://.
 */
async function sortTabs() {
    const urlOf = (t) => t.url || t.pendingUrl || "";
    const byUrl = (a, b) =>
        urlOf(a) < urlOf(b) ? -1 : urlOf(a) > urlOf(b) ? 1 : 0;

    const tabs = await chrome.tabs.query({ currentWindow: true });
    tabs.sort((a, b) => a.index - b.index);

    const seen = new Set();
    const keep = [];
    const dupes = [];
    for (const t of tabs) {
        const url = urlOf(t);
        if (url && seen.has(url)) dupes.push(t.id);
        else {
            if (url) seen.add(url);
            keep.push(t);
        }
    }
    if (dupes.length) await chrome.tabs.remove(dupes);

    // TODO: respect groups:
    // put below pins, above non-grouped,
    //
    // Pinned tabs stay in the pinned region.
    const pinned = keep.filter((t) => t.pinned).sort(byUrl);
    const rest = keep.filter((t) => !t.pinned).sort(byUrl);
    if (pinned.length)
        await chrome.tabs.move(
            pinned.map((t) => t.id),
            { index: 0 },
        );
    if (rest.length)
        await chrome.tabs.move(
            rest.map((t) => t.id),
            { index: pinned.length },
        );
}

chrome.commands.onCommand.addListener((cmd) => {
    if (cmd === "sort") sortTabs().catch(console.error);
});
