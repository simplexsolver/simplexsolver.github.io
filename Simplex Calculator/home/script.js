/*home page feature cards */
const FEATURES=[
  {title:'Step by step',text:'Every tableau is shown with the entering column, leaving row and pivot cell highlighted.',link:'../solver/index.html',cta:'Open the solver'},
  {title:'Learn the method',text:'Five short modules, from what an LP is to practice problems with answers.',link:'../modules/index.html',cta:'Get the modules'},
  {title:'Exact math',text:'Fractions instead of decimals, so 1/3 stays 1/3 and nothing drifts.',link:'../solver/index.html',cta:'Try it'},
  {title:'The team',text:'Meet the people who designed and built Pivot Lab.',link:'../about/index.html',cta:'About the team'},
  {title:'Costomize Page',text:'You can customize the page to your liking.',link:'../settings/index.html',cta:'Customize'}
  
];

document.getElementById('feat').innerHTML=FEATURES.map(f=>`<div class="card"><h2>${f.title}</h2><p>${f.text}</p><a class="btn" href="${f.link}">${f.cta}</a></div>`).join('');
