/* ==========================================================================
   REPUBLIC OF XYQELTH — scripts/export-xyqelth-localstorage.js
   Run this in the BROWSER CONSOLE of the original standalone application
   (the localStorage demo) to produce the JSON export that the Control
   Room's DATA MIGRATION panel accepts.

     → open the old app, press F12, paste this file's contents, press Enter
     → copy the printed JSON into the Control Room migration panel
   ========================================================================== */

(function () {
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem('xyq.' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  var ministries = read('ministries', []).map(function (m) {
    return { name: m.name, holder: m.holder || null };
  });
  var announcements = read('announcements', []).map(function (a) {
    return { title: a.title, body: a.body, author: a.author || null, authorRole: a.authorRole || null, date: a.date || null };
  });
  var elections = read('elections', []).map(function (e) {
    return {
      name: e.name,
      position: e.position,
      status: e.status,
      endsAt: e.endsAt || null,
      endedAt: e.endedAt || null,
      winner: e.winner || null,
    };
  });
  var users = read('users', []).length;
  var output = JSON.stringify(
    { ministries: ministries, announcements: announcements, elections: elections },
    null,
    2
  );
  console.log('%cRepublic of Xyqelth — demo data export', 'font-weight:bold');
  console.log(output);
  try {
    copy(output);
    console.log('Copied to clipboard. (' + users + ' demo accounts will NOT be imported — they must register through /join.)');
  } catch (e) {
    console.log('Copy the JSON above into the Control Room migration panel.');
  }
})();
