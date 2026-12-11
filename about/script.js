
const INTRO='We are a BSIT students team building Simplex Solver as a mini capstone project: a tool that makes the simplex method easier to see and learn.';
const TEAM=[
  {name:'Azrell Matt A. Cardenas',role:'Project Lead',bio:'Planning,system architecture,and core development. A bridge of vision,design,and engineering.',photo:'images/Azrell_Matt.png',links:[{label:'Email',url:'#'}]},
  {name:'Lady Ann Castillo',role:'UI/UX Designer',bio:'Crafted the visual identity,user flows,and interactive prototypes,for intuitive navigatio and clean interface.',photo:'images/Team_Member_2.png',links:[{label:'GitHub',url:'#'},{label:'Email',url:'#'}]},
  {name:'Jenie Rebay',role:'Frontend Developer',bio:'Developed web interface and interactive features that brings the visual design to life.',photo:'images/Team_Member_3.png',links:[{label:'Portfolio',url:'#'}]},
  {name:'Frets Kyle Cabanza',role:'Frontend Developer',bio:'Developed web interface and interactive features that brings the visual design to life. ',photo:'images/Team_Member_4.png',links:[{label:'Email',url:'#'}]},
  {name:'Laizel Carias',role:'Backend Developer',bio:'Engeneered the core Simplex algorithm,and logic behind the project,focused on dlivering fast,accurate linear programming calculations. ',photo:'images/Team_Member_5.png',links:[{label:'Email',url:'#'}]},
  {name:'John Bryan Flestado',role:'Backend Developer',bio:'Engeneered the core Simplex algorithm,and logic behind the project,focused on dlivering fast,accurate linear programming calculations. ',photo:'images/Team_Member_6.png',links:[{label:'Email',url:'#'}]},
  {name:'Myrna Pateno',role:'Backend Developer',bio:'Engeneered the core Simplex algorithm,and logic behind the project,focused on dlivering fast,accurate linear programming calculations. ',photo:'images/Team_Member_7.png',links:[{label:'Email',url:'#'}]},
  
];

document.getElementById('intro').textContent=INTRO;
const ini=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
document.getElementById('team').innerHTML=TEAM.map(t=>`<div class="card">${t.photo?`<img class="av" src="${t.photo}" alt="${t.name}">`:`<div class="av">${ini(t.name)}</div>`}<h2>${t.name}</h2><p class="role">${t.role}</p><p>${t.bio}</p>${t.links.map(l=>`<a href="${l.url}">${l.label}</a>`).join('')}</div>`).join('');
