import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Wordmark from "./Wordmark.jsx";
import ButtonIcon from "../ui/ButtonIcon.jsx";
import { navSections, newTab, site } from "./site.js";

// The navigation bar: the name, one menu per section of the site, and GitHub.
//
// The menus share a single small panel that floats just under the label it belongs to.
// Moving to another label glides the panel along to it, resizing to fit that section's
// links, and the page behind is left as it is. On a narrow screen the same panel becomes
// a sheet of every section. A section written in groups shows each group as its own
// column, under its own heading; a section without groups has no heading, since its
// label is already in the bar.
//
// A pointer opens a menu by resting on a label. Clicking or tapping a label opens its menu
// and holds it open until it is clicked again, so nothing depends on keeping the pointer
// still. With the keyboard, reaching a label opens it and the down arrow moves into the
// links. Escape, a click outside, or leaving the label and its panel closes it.
//
// Three things keep a menu from changing under the pointer on its way to a link:
// - a pointer heading down towards the open panel may cross a neighbouring label without
//   switching to it (see `aiming`);
// - a label must be rested on for a moment before its menu opens or takes over;
// - leaving the label and panel closes the menu only after a pause, so a slip is forgiven.

const INSET = 6; // How far the panel starts to the left of its label, so the words line up.
const EDGE = 12; // The least space between the panel and the side of the window.
const NARROW = "(max-width: 860px)"; // Where the sheet replaces the labels, as in site.css.
// How long the pointer rests on a label before its menu opens, or replaces the open one;
// how long a pointer aimed at the open panel may linger on another label on its way; and
// how long the menu waits to close once the pointer has left it.
const REST = 110, PASSING = 380, LINGER = 340;
const REACH = 24; // How far to either side of the panel still counts as heading for it.

const hovers = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;
// A section's links in groups: its own groups, or one group named for the section.
const groupsOf = (section) => section.groups || [{ label: section.label, items: section.items }];
const external = (item) => (item.external ? newTab : {});

export default function SiteHeader() {
  // The label of the open menu, or null. `shown` keeps the last section in the panel
  // while it closes, so the links do not vanish before the panel has faded out.
  const [open, setOpen] = useState(null);
  const [shown, setShown] = useState(navSections[0].label);
  const [sheet, setSheet] = useState(false);
  // In the phone sheet, the section whose pages are shown; none while the sections are listed.
  const [sheetSection, setSheetSection] = useState(null);
  // Where the panel sits in the bar and how large it is, and whether it was already open
  // and so should glide there rather than appear in place.
  const [box, setBox] = useState({ left: 0, width: 0, height: 0 });
  const [gliding, setGliding] = useState(false);
  const header = useRef(null);
  const content = useRef(null);
  const labels = useRef(new Map());
  const flyout = useRef(null);
  const timer = useRef(0);
  // Whether the open menu was opened by a click, and so stays until dismissed.
  const pinned = useRef(false);
  // Where the pointer is in the bar and where it was a moment before, to tell its direction.
  const trail = useRef({ from: null, at: null });

  const later = (fn, ms) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };
  const show = (label) => {
    clearTimeout(timer.current);
    if (label !== open) setGliding(Boolean(open));
    setSheet(false);
    setOpen(label);
    setShown(label);
  };
  const close = () => {
    clearTimeout(timer.current);
    pinned.current = false;
    setOpen(null);
    setSheet(false);
  };
  // A click holds the label's menu open. A second click on the same label lets it go, but
  // a pointer has usually opened the menu by resting there first, so the first click only pins it.
  const toggle = (label) => {
    if (open === label && pinned.current) return close();
    pinned.current = true;
    show(label);
  };
  const leave = () => hovers() && open && !pinned.current && later(close, LINGER);
  // The pointer's last two places in the bar, a few pixels apart.
  const track = (event) => {
    const at = { x: event.clientX, y: event.clientY }, last = trail.current.at;
    if (!last || Math.hypot(at.x - last.x, at.y - last.y) > 4) trail.current = { from: last, at };
  };
  // Whether the pointer is moving down towards the open panel: carried on in a straight
  // line, it would meet the panel's top edge (or just beside it).
  const aiming = () => {
    const { from, at } = trail.current;
    if (!open || !from || !flyout.current || at.y - from.y < 1) return false;
    const panel = flyout.current.getBoundingClientRect();
    if (at.y >= panel.top) return false;
    const x = from.x + ((at.x - from.x) * (panel.top - from.y)) / (at.y - from.y);
    return x > panel.left - REACH && x < panel.right + REACH;
  };
  const enter = (label) => {
    if (!hovers() || label === open) return clearTimeout(timer.current);
    later(() => show(label), !open ? REST : aiming() ? PASSING : REST);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  // However a menu came to close, the next one starts unpinned.
  useEffect(() => { if (!open) pinned.current = false; }, [open]);

  // The panel takes the size of the links it holds, and lines them up with their label
  // unless that would run it off the side of the window.
  useLayoutEffect(() => {
    const label = labels.current.get(open);
    if (!label) return undefined;
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = content.current;
      const bar = header.current.getBoundingClientRect();
      const left = label.getBoundingClientRect().left - bar.left - INSET;
      setBox({ left: Math.max(EDGE, Math.min(left, bar.width - width - EDGE)), width, height });
    };
    measure();
    // Again whenever the links change size, as when the typeface arrives.
    const watcher = new ResizeObserver(measure);
    watcher.observe(content.current);
    watcher.observe(header.current);
    return () => watcher.disconnect();
  }, [open]);

  // A press anywhere outside the bar and its panel closes an open menu.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => !header.current.contains(event.target) && close();
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // The sheet belongs to narrow screens and the menus to wide ones: crossing over closes both.
  useEffect(() => {
    const narrow = window.matchMedia(NARROW);
    narrow.addEventListener("change", close);
    return () => narrow.removeEventListener("change", close);
  }, []);

  // The arrows move from a label into its links, and up and down among them.
  const onArrow = (event) => {
    if (!open || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    const items = [...content.current.querySelectorAll("a")];
    const at = items.indexOf(document.activeElement);
    event.preventDefault();
    if (event.key === "ArrowDown") items[Math.min(at + 1, items.length - 1)].focus();
    else if (at > 0) items[at - 1].focus();
    else labels.current.get(open)?.focus();
  };

  // While the phone sheet is open the page behind it does not scroll.
  useEffect(() => {
    if (!sheet) return undefined;
    const root = document.documentElement, before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = before; };
  }, [sheet]);

  // Escape closes the panel and gives the label its focus back.
  useEffect(() => {
    if (!open && !sheet) return;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      labels.current.get(open)?.focus();
      close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, sheet]);

  const section = navSections.find((item) => item.label === shown) || navSections[0];
  const busy = Boolean(open) || sheet;
  const inSheet = navSections.find((item) => item.label === sheetSection);
  const links = (items) => (
    <ul className="site-flyout-links">
      {items.map((item) => (
        <li key={item.label}>
          <a href={item.href} onClick={close} {...external(item)}>
            {item.label}
            {item.external && <ButtonIcon name="external" />}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <div className={`site-scrim${sheet ? " is-open" : ""}`} onClick={close} aria-hidden="true" />
      <header
        className="site-header"
        ref={header}
        style={{ "--left": `${box.left}px`, "--width": `${box.width}px`, "--height": `${box.height}px` }}
        onKeyDown={onArrow}
        onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(null)}
      >
        <a className="wordmark" href="/" onClick={close}><Wordmark /></a>
        <nav className="site-nav" aria-label="Main" onMouseMove={track} onMouseLeave={leave}>
          {navSections.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`site-nav-label${open === item.label ? " is-open" : ""}`}
              ref={(node) => {
                if (node) labels.current.set(item.label, node);
                else labels.current.delete(item.label);
              }}
              aria-expanded={open === item.label}
              aria-controls="site-flyout"
              onClick={() => toggle(item.label)}
              onMouseEnter={() => enter(item.label)}
              onMouseLeave={() => clearTimeout(timer.current)}
              onFocus={(event) => (open || event.currentTarget.matches(":focus-visible")) && show(item.label)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <a className="header-action" href={site.github} onClick={close} onFocus={() => setOpen(null)}>
          <ButtonIcon name="github" />
          GitHub
        </a>
        <button
          type="button"
          className={`site-burger${sheet ? " is-open" : ""}`}
          aria-expanded={sheet}
          aria-controls="site-flyout"
          onClick={() => (sheet ? close() : (setOpen(null), setSheetSection(null), setSheet(true)))}
        >
          <span className="sr-only">Menu</span>
          <span className="site-burger-bars" aria-hidden="true"><i /><i /><i /></span>
        </button>

        <div
          className={`site-flyout${gliding ? " is-gliding" : ""}`}
          id="site-flyout"
          ref={flyout}
          data-open={busy ? "true" : "false"}
          onMouseEnter={() => clearTimeout(timer.current)}
          onMouseLeave={leave}
        >
          <div className="site-flyout-inner" ref={content}>
            {sheet ? (
              // On a phone the menu is a full sheet in two steps, as on Apple's site: the
              // sections in large type, and then, on choosing one, its pages.
              inSheet ? (
                <div className="site-sheet site-sheet-pages" key={inSheet.label}>
                  <button type="button" className="site-sheet-back" onClick={() => setSheetSection(null)}>
                    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
                    <span className="sr-only">Back to all sections</span>
                  </button>
                  <p className="site-sheet-title">{inSheet.label}</p>
                  {groupsOf(inSheet).map((group) => (
                    <div key={group.label} className="site-sheet-subgroup">
                      {inSheet.groups && <p className="site-flyout-subhead">{group.label}</p>}
                      {links(group.items)}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="site-sheet site-sheet-sections">
                  {navSections.map((item) => (
                    <button key={item.label} type="button" className="site-sheet-section" onClick={() => setSheetSection(item.label)}>
                      {item.label}
                      <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
                    </button>
                  ))}
                  <a className="site-sheet-section" href={site.github}>
                    GitHub
                    <ButtonIcon name="external" />
                  </a>
                </div>
              )
            ) : (
              <div className="site-flyout-body" key={section.label}>
                <div className="site-flyout-groups">
                  {groupsOf(section).map((group) => (
                    <div key={group.label} className="site-flyout-group">
                      {section.groups && <p className="site-flyout-eyebrow">{group.label}</p>}
                      {links(group.items)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
