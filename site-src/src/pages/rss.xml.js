import {posts} from '../data/posts.js';
import {safetyArticle} from '../data/safety.js';
import {personalName as siteName, personalDescription as siteDescription} from '../data/site.js';
export function GET({site}) {
 const u=site.origin; const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 return new Response('<?xml version="1.0" encoding="UTF-8"?>'+'<rss version="2.0"><channel><title>'+esc(siteName)+'</title><link>'+u+'</link><description>'+esc(siteDescription)+'</description><language>zh-CN</language>'+[...posts, safetyArticle].map(p=>{const url=u+(p.url || '/notes/'+p.slug+'/');return '<item><title>'+esc(p.title)+'</title><link>'+url+'</link><guid>'+url+'</guid><description>'+esc(p.subtitle)+'</description><pubDate>'+new Date(p.date).toUTCString()+'</pubDate></item>'}).join('')+'</channel></rss>',{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
