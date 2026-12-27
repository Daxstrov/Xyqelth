/* ==========================================================================
   REPUBLIC OF XYQELTH — app/charter/page.tsx (NATIONAL CHARTER)
   THE XYQELTH NATIONAL CHARTER & PLATFORM RULEBOOK, rendered on-page in
   full — founding principles, governance, citizenship, platform terms,
   privacy and safety. Real text on the page, never a PDF embed. Public
   and reachable before creating an account (it sits in the bottom dock
   next to Home · Map · Government · Elections · Profile). Replaces the
   old /about page. Linked from the profile page too.
   ========================================================================== */

import type { Metadata } from 'next';
import NationalFooter from '@/components/layout/NationalFooter';
import {
  CHARTER_VERSION,
  CHARTER_DATE,
  charterDisclaimer,
  charterDocStatus,
  charterIntroNote,
  charterParts,
  charterOffices,
  charterChecklist,
  charterStatement,
  type CharterArticle,
} from '@/lib/charter';

export const metadata: Metadata = { title: 'National Charter' };

export default function CharterPage() {
  return (
    <section>
      <div className="page-head">
        <p className="page-label">THE FOUNDING DOCUMENT</p>
        <h1 className="page-title">NATIONAL CHARTER</h1>
        <p className="page-desc">
          Founding principles, governance, citizenship, platform terms, privacy and
          safety — the complete rulebook of the Republic.
        </p>
        <p className="charter-version">
          VERSION {CHARTER_VERSION} · {CHARTER_DATE} · FULL TEXT
        </p>
      </div>

      <div className="charter-body">
        {/* The honest status banner always leads the document. */}
        <div className="card charter-banner">
          <p className="charter-banner-title">IMPORTANT STATUS &amp; REAL-WORLD DISCLAIMER</p>
          {charterDisclaimer.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="card charter-note">
          <p className="charter-banner-title">DOCUMENT STATUS</p>
          {charterDocStatus.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p className="charter-interpretation">{charterIntroNote}</p>
        </div>

        <nav className="card charter-toc" aria-label="Charter contents">
          <p className="charter-banner-title">CONTENTS</p>
          <ol className="charter-toc-list">
            {charterParts.map((part) => (
              <li key={part.part}>
                <a href={'#part-' + part.part.toLowerCase()}>
                  Part {part.part} — {part.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {charterParts.map((part) => (
          <section key={part.part} id={'part-' + part.part.toLowerCase()} className="card charter-part">
            <p className="charter-part-label">PART {part.part}</p>
            <h2 className="charter-part-title">{part.title}</h2>
            {part.articles.map((article: CharterArticle) => (
              <article key={article.n} className="charter-article">
                <h3 className="charter-article-title">
                  Article {article.n} — {article.title}
                </h3>
                {article.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {/* Article 9 carries the national offices table. */}
                {article.n === 9 && (
                  <div className="charter-table-wrap">
                    <table className="charter-table">
                      <thead>
                        <tr>
                          <th scope="col">Office</th>
                          <th scope="col">Core responsibility</th>
                        </tr>
                      </thead>
                      <tbody>
                        {charterOffices.map((o) => (
                          <tr key={o.office}>
                            <td className="charter-office">{o.office}</td>
                            <td>{o.duty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </section>
        ))}

        <section className="card charter-part">
          <p className="charter-part-label">REQUIRED OPERATOR CHECKLIST</p>
          <h2 className="charter-part-title">Before public launch</h2>
          <ul className="charter-checklist">
            {charterChecklist.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <div className="card charter-statement">
          <p className="charter-banner-title">OFFICIAL PROJECT STATEMENT</p>
          <p>{charterStatement}</p>
        </div>
      </div>

      <NationalFooter />
    </section>
  );
}
