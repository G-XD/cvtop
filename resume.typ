// Standalone: typst compile --font-path fonts --ignore-system-fonts --input lang=zh resume.typ
#let config = yaml("config.yaml")
#let decorations = config.at("decorations", default: (:))
#let decorate(key) = decorations.at(key, default: true)
#let lang = sys.inputs.at("lang", default: config.at("default_language", default: "zh"))
#let theme = sys.inputs.at("theme", default: "latte")
#assert(("zh", "en").contains(lang), message: "lang = zh | en")
#assert(("latte", "mocha").contains(theme), message: "theme = latte | mocha")
#let zh = lang == "zh"
#let ui = json("labels.json").at(lang)
#let colors = json("themes/" + theme + ".json")
#let file = "resume." + lang + ".yaml"
#let cv = if "data" in sys.inputs {json(sys.inputs.data)} else {yaml(file)}
#let raw-profile = cv.at("profile", default: (:))
#assert(raw-profile.at("name", default: "").trim() != "", message: file + ": 请填写 profile.name")

// An ancestor can hide a module or item even if its descendants request display.
#let shown(x) = type(x) != dictionary or x.at("pdf", default: true)
#let enabled(key) = (config, cv).all(doc => shown(doc.at("sections", default: (:)).at(key, default: (:))))
#let line-text(x) = if type(x) == str { x } else if shown(x) { x.text } else { "" }
#let lines(items) = items.map(line-text).filter(s => s != "")
#let profile = if enabled("profile") and shown(raw-profile) {raw-profile} else {(:)}
#let name = profile.at("name", default: "").trim()
#let role = profile.at("role", default: "")
#let contacts = profile.at("contacts", default: ()).filter(shown)
#let summary = if enabled("summary") {line-text(cv.at("summary", default: ""))} else {""}
#let skills = if enabled("skills") {
  cv.at("skills", default: (:)).pairs().map(((k, v)) => (
    key: if k == "languages" {"lang"} else {k}, items: lines(v),
  )).filter(group => group.items.len() > 0)
} else {()}

#let head = ("profile", "summary", "skills")
#let lists = ("experience", "projects", "opensource", "education", "writing", "research", "awards")
#let preferred = cv.at("section_order", default: config.at("section_order", default: ()))
#assert(preferred.dedup().len() == preferred.len(), message: "section_order: 重复的模块")
#let order = head.filter(k => k not in preferred) + preferred + lists.filter(k => k not in preferred)
#let present = (profile: name != "", summary: summary != "", skills: skills.len() > 0)
#let intro = ()
#let groups = ()
#let count = 0
#for id in order {
  assert(id in head or id in lists, message: "section_order: " + id)
  if not enabled(id) { continue }
  if id in head {
    if not present.at(id) { continue }
    if groups.len() == 0 {
      intro.push(id)
      continue
    }
  }
  let rows = if id in lists {cv.at(id, default: ()).filter(shown)} else {()}
  if id in lists and rows.len() == 0 { continue }
  groups.push((id: id, offset: count, rows: rows))
  count += rows.len()
}

#let period(row) = {
  if "date" in row {return row.date.replace("-", ".")}
  let start = row.at("start", default: "").replace("-", ".")
  let end = row.at("end", default: if start != "" and row.at("status", default: "") == "running" {ui.present} else {""})
  (start, end.replace("-", ".")).filter(s => s != "").join(" - ")
}
#let month-no(s) = {
  let (y, m) = s.split("-")
  int(y) * 12 + int(m)
}
#let uptime(jobs) = {
  let today = datetime.today(offset: 0)
  let now = today.year() * 12 + today.month()
  let months = (:)
  for j in jobs {
    if "start" not in j { continue }
    let last = if "end" in j {month-no(j.end)} else if j.at("status", default: "") == "running" {now}
    if last == none { continue }
    for m in range(month-no(j.start), calc.min(last, now) + 1) { months.insert(str(m), true) }
  }
  if months.len() == 0 {return ""}
  let y = calc.floor(months.len() / 12)
  let m = calc.rem(months.len(), 12)
  ((if y > 0 {str(y) + ui.years}), (if m > 0 {str(m) + ui.months})).filter(x => x != none).join(" ")
}

// Keep the print hierarchy legible in both colour and grayscale.
#let ink = rgb(colors.ink)
#let body = rgb(colors.text)
#let muted = rgb(colors.muted)
#let accent = rgb(colors.accent)
#let blue = rgb(colors.blue)
#let green = rgb(colors.positive)
#let purple = rgb(colors.purple)
#let rule = rgb(colors.surface)
#let paper = rgb(colors.paper)
#let mono(s, color: muted, size: 9.5pt, bold: false) = text(
  s, fill: color, size: size, weight: if bold {700} else {400},
)
#let pid(n) = "0" * calc.max(0, 3 - str(n).len()) + str(n)
#let active-fill = if theme == "latte" {rgb("#f2f6ff")} else {rgb(colors.mantle)}
#let branch = if theme == "latte" {rgb("#acb8ce")} else {rgb(colors.overlay)}
#let web-url(s) = {
  let s = s.trim()
  assert(s.starts-with(regex("^https?://[^\\s]+$")), message: file + ": 请使用 http(s) 链接")
  s
}
#let contact-url(c) = if c.type == "email" {"mailto:" + c.value} else {web-url(c.value)}

// Literal text plus three inline forms. No evaluation of user-provided code.
#let token = regex("\\*\\*([^*\\n]+)\\*\\*|`([^`\\n]+)`|\\[([^\\[\\]\\n]+)\\]\\((https?://[^\\s()]+)\\)")
#let inline(s) = {
  let cursor = 0
  for m in s.matches(token) {
    s.slice(cursor, m.start)
    let (bold, code, title, url) = m.captures
    if bold != none {
      let strong = text(bold, fill: accent, weight: 700)
      if bold.len() <= 14 {box(strong)} else {strong}
    } else if code != none {
      text(code, fill: ink)
    } else {
      link(web-url(url), underline(text(title, fill: accent)))
    }
    cursor = m.end
  }
  s.slice(cursor)
}
// Keep a quiet folio only on documents with multiple pages.
#let foot = context {
  let total = counter(page).final().first()
  if total > 1 {
    align(right, mono(str(counter(page).get().first()) + " / " + str(total), size: 9pt))
  }
}
#set document(title: (name, role, ui.title).filter(s => s != "").join(" | "), author: name)
#set page(paper: "a4", fill: paper, margin: (x: 15mm, top: 14mm, bottom: 15mm), footer: foot, footer-descent: 30%)
#set text(font: ("JetBrains Mono", "Cvtop Han"), lang: lang, size: if zh {11pt} else {10.35pt}, fill: body)
#set par(justify: false, leading: if zh {7.4pt} else {7.5pt}, spacing: 0pt)
// An empty box permits a line break without adding a character to copied text.
#show regex("[!-~]{24}"): part => part + box()

// Align short field names while allowing long skill categories to grow.
#let field(key, value) = grid(
  columns: (auto, auto), column-gutter: 6pt, align: top,
  box(width: if key.len() <= 5 {28.5pt} else {auto},
    mono(key, color: accent, bold: true)),
  value,
)
#let info(parts) = {
  let items = parts
  if "profile" in parts and contacts.len() > 0 {
    let index = parts.position(p => p == "profile") + 1
    if parts.at(index, default: "") == "summary" {index += 1}
    items.insert(index, "contacts")
  }
  stack(dir: ttb, spacing: 13pt, ..items.map(id => {
    if id == "profile" {
      let who = [#text(size: 24pt, weight: 700, fill: ink, name)#if decorate("cursor") {h(4pt); box(width: 4pt, height: 17.8pt, fill: blue)}]
      let extras = ("city", "availability").filter(key => key in profile)
      let position = {
        text(role, size: 13pt, weight: 700, fill: accent)
        for (i, key) in extras.enumerate() {
          if role != "" or i > 0 {h(8pt); mono("·", size: 10pt); h(8pt)}
          mono(profile.at(key), size: 10pt)
        }
      }
      layout(size => {
        if role == "" and extras.len() == 0 {who}
        else if measure(who).width + 13pt + measure(position).width > size.width {
          stack(dir: ttb, spacing: 10pt, who, position)
        } else {
          grid(columns: (auto, 1fr), column-gutter: 13pt, align: horizon, who, position)
        }
      })
    } else if id == "summary" {
      text(size: 10.5pt, inline(summary))
    } else if id == "contacts" {
      let fields = contacts.map(c => (
        (email: "mail", website: "web", github: "git").at(c.type),
        link(contact-url(c), mono(c.value.trim().replace(regex("^https?://"), ""), color: ink)),
      ))
      layout(size => {
        let line = {
          for (i, pair) in fields.enumerate() {
            let (key, value) = pair
            if i > 0 {h(18pt)}
            if i == 0 {box(width: 28.5pt, mono(key, color: accent, bold: true))}
            else {mono(key, color: accent, bold: true)}
            h(6pt)
            value
          }
        }
        if measure(line).width <= size.width {line}
        else { stack(dir: ttb, spacing: 8pt, ..fields.map(((key, value)) => field(key, value))) }
      })
    } else {
      stack(dir: ttb, spacing: 10pt, ..skills.map(group => field(
        group.key, mono(group.items.join(" · "), color: body),
      )))
    }
  }))
}
#let banner() = {
  let work = groups.find(g => g.id == "experience")
  let duration = if work == none {""} else {uptime(work.rows)}
  grid(columns: (1fr, auto), column-gutter: 12pt, align: horizon,
    [#mono(profile.at("user", default: "me") + "@dev", color: accent, bold: true, size: 10.5pt)#mono(":~", color: purple, bold: true, size: 10.5pt)#mono(" $ ", color: green, bold: true, size: 10.5pt)#mono("cvtop", color: ink, bold: true, size: 10.5pt)],
    if duration != "" [#mono("UPTIME", color: muted, size: 9pt)#h(9pt)#mono(duration, color: ink, bold: true, size: 9.5pt)],
  )
  v(10pt)
  line(length: 100%, stroke: 0.55pt + rule)
  if intro.len() > 0 {
    v(19pt)
    info(intro)
  }
}
#let columns(pid, title, time) = grid(
  columns: (34pt, 1fr, auto), align: horizon,
  pid, grid.cell(inset: (right: 9pt), title), time,
)
#let section(g) = block(width: 100%, above: 24pt, below: 17pt, sticky: true)[
  #grid(columns: (auto, auto, 1fr), align: horizon, column-gutter: 8pt,
    rect(width: 11pt, height: 1.65pt, fill: blue),
    text(ui.sections.at(g.id), size: 13pt, weight: 700, fill: accent),
    line(length: 100%, stroke: 0.55pt + rule),
  )
]
#let title(row, size: 12pt) = {
  let heading = text(if "company" in row {row.company} else {row.name}, size: size, weight: 700, fill: ink)
  if "url" in row {
    link(web-url(row.url), [#heading#h(3pt)#mono("↗", color: accent)])
  } else {heading}
  if "role" in row {
    h(10pt)
    let caption = text(row.role, size: if zh {10pt} else {9pt}, fill: muted)
    if row.role.clusters().len() <= 16 {box(caption)} else {caption}
  }
  if row.at("stack", default: ()).len() > 0 {
    h(9pt)
    mono(row.stack.join(" / "), size: 9pt)
  }
}
#let entry(id, row) = {
  let work = "company" in row
  let selected = work and row.at("status", default: "") == "running" and decorate("highlight")
  block(width: 100%, sticky: true, breakable: false,
    inset: (x: 9pt, y: if work {6pt} else {0pt}),
    fill: if selected {active-fill},
    stroke: if selected {(left: 1.8pt + blue)}, outset: (left: if selected {-0.9pt} else {0pt}),
  )[
    #columns(
      mono(pid(id), color: if selected {accent} else {muted}),
      title(row, size: if zh {12pt} else {11.7pt}),
      mono(period(row), color: body),
    )
  ]
}
#let prose(row, nested: false) = {
  let content = lines(row.at("highlights", default: ()))
  // Print results before the explanation. Preserve author order within highlights.
  if "description" in row {content.push(row.description)}
  for s in content {
    v(if zh {10.7pt} else {11.5pt})
    block(inset: if nested {0pt} else {(left: 43pt, right: 5pt)}, inline(s))
  }
}
// Keep short entries together and allow long entries to continue on a new page.
#let keep-short(contents, inset: 0pt) = layout(size => {
  let part = block(width: 100%, inset: inset, contents)
  let long = measure(part, width: size.width).height > size.height / 3
  block(width: 100%, breakable: long, part)
})
#let project(p, last: false) = {
  let stroke = 0.6pt + branch
  keep-short(inset: (left: 44pt, right: 8pt))[
    #grid(columns: (16pt, 1fr),
      grid.cell(stroke: if not last {(left: stroke)})[
        #if last {place(top + left, line(end: (0pt, 21pt), stroke: stroke))}
        #place(top + left, dy: 21pt, line(length: 10pt, stroke: stroke))
      ],
      block(inset: (top: 16pt, bottom: if last {0pt} else {6pt}))[
        #title(p, size: if zh {11.5pt} else {10.7pt})
        #prose(p, nested: true)
      ],
    )
  ]
}

#banner()
#for group in groups {
  section(group)
  if group.id in head { info((group.id,)) }
  for (i, row) in group.rows.enumerate() {
    let id = group.offset + i + 1
    if i > 0 {v(if "company" in row {22pt} else {18pt})}
    if "company" in row {
      entry(id, row)
      prose(row)
      let children = row.at("projects", default: ()).filter(shown)
      for (index, child) in children.enumerate() {
        project(child, last: index == children.len() - 1)
      }
    } else {
      keep-short[
        #entry(id, row)
        #prose(row)
      ]
    }
  }
}
