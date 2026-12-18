// dev contact sheet: node sheet.js -> sheet.html
const D=require('./dogs.js'),{BREEDS}=require('./breeds.js'),fs=require('fs');
fs.writeFileSync(__dirname+'/sheet.html','<body style="margin:0;display:grid;grid-template-columns:repeat(7,170px);background:#fff4f0;font:12px sans-serif">'+BREEDS.map(b=>'<div style="text-align:center">'+D.svg(b)+'<br>'+b.name+'</div>').join('')+'</body>');
