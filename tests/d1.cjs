// D1-Ersatz auf echtem SQLite, mit dem ausgelieferten Tabellenschema.
const {DatabaseSync}=require('node:sqlite'),fs=require('node:fs'),path=require('node:path');
module.exports=({schema=true}={})=>{
 const sql=new DatabaseSync(':memory:'),ddl=fs.readFileSync(path.join(__dirname,'../tools/gutessen-kosten.sql'),'utf8');
 if(schema)sql.exec(ddl);
 return {sql,ddl,prepare:q=>({bind:(...v)=>({run:async()=>({meta:{changes:Number(sql.prepare(q).run(...v).changes)}}),first:async()=>sql.prepare(q).get(...v)||null})})};
};
