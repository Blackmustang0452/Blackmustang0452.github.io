import {posts} from '../data/posts.js';
export function GET({site}) {
 const u=site.origin; const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 return new Response('<?xml version="1.0" encoding="UTF-8"?>'+'<rss version="2.0"><channel><title>可解释性笔记</title><link>'+u+'</link><description>Karry Wang 的机制可解释性与推荐系统笔记</description><language>zh-CN</language>'+posts.map(p=>{const url=u+'/notes/'+p.slug+'/';return '<item><title>'+esc(p.title)+'</title><link>'+url+'</link><guid>'+url+'</guid><description>'+esc(p.subtitle)+'</description><pubDate>'+new Date(p.date).toUTCString()+'</pubDate></item>'}).join('')+'</channel></rss>',{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
