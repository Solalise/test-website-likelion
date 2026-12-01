'use client';
import {useState} from 'react';
import Link from 'next/link';
export default function Search(){
 const [q,setQ]=useState(''),[results,setResults]=useState<{id:number;title:string}[]|null>(null),[error,setError]=useState('');
 return <div className="search-area"><form onSubmit={async e=>{e.preventDefault();setError('');try{const r=await fetch('/api/posts?q='+encodeURIComponent(q));const data=await r.json();if(!r.ok){setError(data.error);setResults(null);}else setResults(data.posts);}catch{setError('검색에 실패했습니다. 다시 시도해주세요.');}}}><input aria-label="게시글 검색" placeholder="궁금한 이야기 검색하기" value={q} onChange={e=>setQ(e.target.value)}/><button className="button">검색</button></form>{error&&<p role="alert">{error}</p>}{results&&<div className="search-results"><b>검색 결과 {results.length}개</b>{results.map(p=><Link key={p.id} href={'/posts/'+p.id}>{p.title} <small>#{p.id}</small></Link>)}{!results.length&&<p>검색된 이야기가 없습니다.</p>}<button className="ghost" onClick={()=>setResults(null)}>결과 닫기</button></div>}</div>;
}
