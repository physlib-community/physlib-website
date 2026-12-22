import { useEffect, useState } from "react";
import { scrollToHash } from "../../site/scrollToHash.js";
import NavBar from "../../site/NavBar.jsx";
import SiteFooter from "../../site/SiteFooter.jsx";
import ButtonIcon from "../../ui/ButtonIcon.jsx";
import { newTab, site, to } from "../../site/site.js";
import maintainers from "../../data/Maintainers.json";
import "../../styles/bands.css";
import "./team.css";

const byLogin = ([a], [b]) => a.localeCompare(b, "en");

// The contributors the site already knows of (public/data/contributors.json, drawn from
// the library's history), as [login, picture], for when GitHub cannot be asked. Null if
// that cannot be read either.
async function getKnownContributors() {
  try {
    const { logins } = await (await fetch("/data/contributors.json")).json();
    const known = [...new Set(logins.filter(Boolean))];
    return known.length ? known.map((login) => [login, `https://avatars.githubusercontent.com/${login}?s=48`]).sort(byLogin) : null;
  } catch {
    return null;
  }
}

// Everyone GitHub lists as a contributor to the library, as [login, picture], sorted by
// login. Asked of GitHub's public API when the page opens. GitHub allows a visitor only
// so many questions an hour, so if it cannot be reached the site's own list is shown.
async function getContributors() {
  return (await askGitHub()) ?? getKnownContributors();
}

async function askGitHub() {
  const profiles = new Map();
  const url = new URL(`https://api.github.com/repos${new URL(site.github).pathname}/contributors`);
  url.searchParams.set("per_page", "100");
  try {
    for (let page = 1; ; page++) {
      url.searchParams.set("page", String(page));
      const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) return null;
      for (const { login, avatar_url } of await response.json()) {
        if (login) profiles.set(login, avatar_url);
      }
      if (!response.headers.get("link")?.includes('rel="next"')) {
        return [...profiles].sort(byLogin);
      }
    }
  } catch {
    return null;
  }
}

// One maintainer: the name, linked to GitHub, and a few lines. No portraits are shown:
// they would need each person's permission.
function Maintainer({ maintainer }) {
  return (
    <li>
      <div>
        <h3>
          <a href={`https://github.com/${maintainer.github}`} {...newTab}>{maintainer.name}</a>
        </h3>
        {maintainer.summary.trim().split(/\n\s*\n/).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </li>
  );
}

// Team is built as the home and About pages are: full-width bands, one for each part of
// the page, one after another.
export default function TeamPage() {
  // undefined while GitHub is being asked, null if it could not be reached.
  const [contributors, setContributors] = useState(undefined);
  useEffect(() => {
    let current = true;
    getContributors().then((list) => current && setContributors(list));
    return () => { current = false; };
  }, []);

  // A link such as /team#maintainers.
  useEffect(scrollToHash, []);

  return (
    <div className="bb team">
      <NavBar />
      <main>
        <section className="theme-light team-opening" data-tone="light">
          <div className="wrap">
            <h1>Physlib Team</h1>
            <p className="team-opening-intro">
              Meet the maintainers and contributors who build and maintain Physlib.
            </p>
          </div>
        </section>

        <section id="maintainers" aria-labelledby="maintainers-title" className="theme-white bb-band team-band" data-tone="light">
          <div className="wrap">
            <div className="bb-band-head">
              <h2 id="maintainers-title">Maintainers</h2>
              <p>
                The maintainers review and merge pull requests and look after the library. To contact
                them, please use the <a href={site.zulip} {...newTab}>Lean Zulip</a>.
              </p>
            </div>
            <ul className="team-maintainers">
              {maintainers.map((maintainer) => <Maintainer key={maintainer.name} maintainer={maintainer} />)}
            </ul>
          </div>
        </section>

        <section id="contributors" aria-labelledby="contributors-title" className="theme-white bb-band team-band team-band-pale" data-tone="light">
          <div className="wrap">
            <div className="bb-band-head">
              <h2 id="contributors-title">Contributors</h2>
              <p>
                Physlib is built by contributors who write and review Lean code, document
                the library, and develop the tools around it.
              </p>
            </div>
            {contributors && (
              <ul aria-label="GitHub contributors" className="team-contributors">
                {contributors.map(([login, avatarUrl]) => (
                  <li key={login}>
                    <a href={`https://github.com/${encodeURIComponent(login)}`} {...newTab}>
                      {avatarUrl && <img src={avatarUrl} alt="" width="24" height="24" loading="lazy" />}
                      {login}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {contributors === null && (
              <p className="team-unavailable">The contributor list is temporarily unavailable. You can still open it on GitHub.</p>
            )}
            <p className="team-links">
              <a className="bb-more" href={`${site.github}/graphs/contributors`} {...newTab}>Contributors on GitHub <ButtonIcon name="external" /></a>
              <a className="bb-more" href={site.contributions} {...newTab}>Contribution reports <ButtonIcon name="external" /></a>
              <a className="bb-more" href={to("/monthly-updates")}>Monthly Updates <ButtonIcon name="arrow" /></a>
            </p>
          </div>
        </section>

        <section id="get-involved" aria-labelledby="get-involved-title" className="theme-dark bb-band team-band team-band-deep" data-tone="dark">
          <div className="wrap">
            <div className="bb-band-head">
              <h2 id="get-involved-title">Get Involved</h2>
              <p>
                Physlib is a community project. There are many ways to contribute,
                whether you&apos;re a physicist, a Lean enthusiast, or both.
              </p>
            </div>
            <p className="team-links">
              <a className="bb-more" href={to("/get-involved")}>Ways to Contribute <ButtonIcon name="arrow" /></a>
              <a className="bb-more" href={site.zulip} {...newTab}>Join the Zulip <ButtonIcon name="arrow" /></a>
            </p>
          </div>
        </section>
      </main>
      <div className="theme-dark bb-foot" data-tone="dark"><SiteFooter /></div>
    </div>
  );
}
