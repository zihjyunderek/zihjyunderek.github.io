// Layout of the one-page CV; the wording is in cv.yaml and cv_zh.yaml.
// A4, white ground, one column. English: Source Serif 4 for the name, section
// names, organizations and labels, Source Sans 3 for the text. Chinese: CV
// Sans TC throughout (a renamed subset of IBM Plex Sans TC), its own Latin and
// digits included, in semibold for the same headings. Earth tones mark structure only; links carry no underline, and
// link icons are white on a black disc.
#let zh = sys.inputs.at("lang", default: "en") == "zh"
#let d = yaml(if zh { "cv_zh.yaml" } else { "cv.yaml" })
#let l = d.labels

#let ink = rgb("#26211D")    // text
#let soft = rgb("#6A5F54")   // dates, places
#let earth = rgb("#7A5236")  // section names, bullets
#let rule = rgb("#DDD5CA")   // hairlines
#let space = 0.93            // scale of the vertical gaps: lower it when a line is added

#let sans = "Source Sans 3"
#let body-font = if zh { ("CV Sans TC", sans) } else { sans }  // sans draws the superscript 2
#let head = if zh { (font: "CV Sans TC", weight: 600) } else { (font: "Source Serif 4", weight: 600) }
#let name = if zh { (font: "CV Sans TC", weight: 600, tracking: 0.16em) } else { (font: "Source Serif 4 Display", weight: 600) }

#set document(title: if zh { d.name + "，履歷" } else { d.name + ", CV" }, author: d.name, date: none)
#set page(paper: "a4", margin: (x: 23mm, top: 19mm, bottom: 17mm), fill: white)
#set text(font: body-font, fallback: false, size: if zh { 9.5pt } else { 10.3pt })
#set text(fill: ink, hyphenate: false, number-type: "lining")
#set text(..if zh { (lang: "zh", region: "TW") } else { (lang: "en", region: "US") })
#let lead = if zh { 0.86em } else { 0.72em }
#set par(leading: lead, spacing: lead, justify: false)

#let title(body, ..style) = text(..head, ..style, body)
// The icon is centred on the text without making its line taller.
#let mark(icon, size) = box(width: size, height: 0.66em, place(horizon + left, image("icons/" + icon + ".svg", height: size)))
#let badge(c, icon: 11pt) = link(c.url, box({ mark(c.icon, icon); h(4.5pt); c.text }))
#let row(a, b) = grid(columns: (1fr, auto), column-gutter: 10pt, align: (left, right), a, b)
#let bullet(b) = grid(columns: (0.95em, 1fr), text(font: sans, fill: earth, size: 1.1em)[•], b)
#let gap = v(space * 8.5pt, weak: true)
#let entry(i, above, body) = block(above: if i == 0 { 0pt } else { space * above }, below: 0pt, breakable: false, body)
#let section(name) = block(above: space * 24pt, below: space * 12.5pt, sticky: true, {
  title(name, size: 1.16em, fill: earth)
  v(6pt, weak: true)
  line(length: 100%, stroke: 0.5pt + rule)
})
// Organization and dates, then role and place.
#let entry-head(e) = {
  row(title(e.org, size: 1.03em), text(fill: soft, e.when))
  gap
  row(e.role, text(fill: soft, e.side))
}

#align(center, {
  text(size: 21pt, ..name, d.name)
  if zh { h(-3.4pt) }  // the tracking after the last character, so the name is centred
  v(space * 15pt, weak: true)
  set text(size: if zh { 8.3pt } else { 9.3pt })
  d.contact.map(badge).join(h(10pt))
})

#section(l.education)
#for (i, e) in d.education.enumerate() {
  entry(i, 16pt, {
    entry-head(e)
    if "thesis" in e { gap; [#l.thesis#link(e.thesis.url, e.thesis.text)] }
  })
}

#section(l.experience)
#for (i, e) in d.experience.enumerate() {
  entry(i, 19pt, { entry-head(e); for b in e.bullets { gap; bullet(b) } })
}

#section(l.projects)
#for (i, p) in d.projects.enumerate() {
  entry(i, 17pt, {
    row(title(p.name, size: 1.03em), { set text(size: 0.92em); p.links.map(c => badge(c, icon: 10.5pt)).join(h(11pt)) })
    for b in p.bullets { gap; bullet(b) }
  })
}

#section(l.skills)
#grid(columns: (auto, 1fr), column-gutter: 16pt, row-gutter: space * 9.5pt,
  title(l.honors), [#link(d.honors.url, d.honors.text)#l.sep#d.honors.note],
  ..d.skills.map(s => (title(s.at(0)), s.at(1))).flatten())

// Read by build_cv.py, which stops unless this is 1.
#context [#metadata(counter(page).final().first()) <pages>]
