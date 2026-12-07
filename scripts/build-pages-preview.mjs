// Produce a separate GitHub Pages artifact from the unchanged root-domain build.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {root,dist} from '../src/paths.mjs';

const name=process.env.PAGES_PREVIEW_DIR || 'dist-pages';
if (!/^dist-pages(?:-[a-z0-9-]+)?$/.test(name)) throw new Error('Invalid preview output directory');
const target=path.join(root,name);
if (fs.existsSync(target)) throw new Error('dist-pages already exists; preserve or remove it explicitly before building');
execFileSync(process.execPath,[path.join(root,'scripts/build.mjs')],{cwd:root,stdio:'inherit'});
fs.cpSync(dist,target,{recursive:true,errorOnExist:true,force:false});
const base='/Domian';
const localImage=/https:\/\/domian-161\.ru(\/(?:assets|objects|output|lands|newbuilds|seo|JK|images)\/[^\s"'<>\\)\]}]+?\.(?:png|jpe?g|webp|gif|avif|svg|ico))(?![\w])/gi;
const pathStart=/(^|["'`=(,\s])\/(assets|objects|output|lands|newbuilds|seo|JK|images|obekt|construction|guides|team|ui-blocks)(?=\/)/gm;
const pageStart=/(^|["'`=(,\s])\/(index|apartments|houses|lands|newbuilds|commercial|rent|construction|privacy|cookies|personal-data-consent|property-valuation|sell-apartment|offer|thanks|showcase-aksay-secondary|details)(?=\.html(?:[?#"'`\s]|$))/gm;
function rewrite(text){return text.replace(localImage,(_,p)=>base+p).replace(/%2F(assets|objects|output|lands|newbuilds|seo|JK|images|obekt|construction|guides|team)(?=%2F)/gi,(_,p)=>'%2FDomian%2F'+p).replace(pathStart,(_,before,p)=>before+base+'/'+p).replace(pageStart,(_,before,p)=>before+base+'/'+p).replace(/(href\s*=\s*["'])\/(?=[#"'])/gi,(_,prefix)=>prefix+base+'/');}
function html(text){
 const protectedBlocks=[];
 const protectedText=text.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>|<link\b[^>]*rel=["']canonical["'][^>]*>/gi,block=>`\u0001SEO${protectedBlocks.push(block)-1}\u0002`);
 const body=rewrite(protectedText).replace(/\u0001SEO(\d+)\u0002/g,(_,i)=>protectedBlocks[Number(i)]);
 const clean=body.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'');
 const directive='<meta name="robots" content="noindex,nofollow,noarchive">';
 return /<head\b[^>]*>/i.test(clean)?clean.replace(/<head\b[^>]*>/i,m=>m+directive):directive+clean;
}
let count=0;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())walk(file);else if(/\.(?:html|css|js|json)$/i.test(e.name)){
 let s=fs.readFileSync(file,'utf8');s=e.name.endsWith('.html')?html(s):rewrite(s);
 // Generated catalogue URLs must still pass the existing listing URL guard.
 if(file.endsWith(path.join('assets','js','main.js')))s=s.replace("return /^\\/obekt\\/[a-z][a-z0-9_-]*\\.html$/.test(item.url || '')", "return /^\\/Domian\\/obekt\\/[a-z][a-z0-9_-]*\\.html$/.test(item.url || '')");
 fs.writeFileSync(file,s);count++;
}}}
walk(target);
// Let crawlers fetch the per-page noindex directive; omit the production sitemap.
fs.writeFileSync(path.join(target,'robots.txt'),'User-agent: *\nAllow: /\n');
console.log(`Prepared ${count} text resources in ${target} for ${base}/`);
