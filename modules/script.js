
const MODULES=[
  {title:'1 · Introduction to Linear Programming',level:'Beginner',time:'10 min',file:'module-1-intro-to-linear-programming.pdf',desc:'Variables, objectives, constraints and why simplex exists.'},
  {title:'2 · Standard Form and Slack Variables',level:'Beginner',time:'10 min',file:'module-2-standard-form-and-slack-variables.pdf',desc:'Turn inequalities into equations the simplex method can use.'},
  {title:'3 · The Simplex Tableau, Step by Step',level:'Intermediate',time:'20 min',file:'module-3-the-simplex-tableau-step-by-step.pdf',desc:'A full worked example with every tableau and pivot explained.'},
  {title:'4 · Reading Results and Special Cases',level:'Intermediate',time:'15 min',file:'module-4-reading-results-and-special-cases.pdf',desc:'Interpret the answer, verify it, and spot unbounded or degenerate problems.'}
];

document.getElementById('mods').innerHTML=MODULES.map(m=>`<div class="card"><span class="tag">${m.level} · ${m.time}</span><h2>${m.title}</h2><p>${m.desc}</p><a class="btn go" href="files/${m.file}" download>Download PDF</a></div>`).join('');
