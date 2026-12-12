'use client';

import {useState} from 'react';
import {saveHomepageGalleryOrder} from '@/app/admin/actions';
import {DeleteGalleryImageForm} from '@/components/delete-gallery-forms';

type Photo={id:string;caption:string|null;homepage_priority:number|null;url:string};

export function GalleryPhotoOrder({albumId,images}:{albumId:string;images:Photo[]}){
  const [photos,setPhotos]=useState(()=>[
    ...images.filter(photo=>photo.homepage_priority!==null).sort((a,b)=>(a.homepage_priority||0)-(b.homepage_priority||0)),
    ...images.filter(photo=>photo.homepage_priority===null),
  ]);
  const [draggedId,setDraggedId]=useState<string|null>(null);
  const formId=`homepage-order-${albumId}`;

  function move(from:number,to:number){
    if(to<0||to>=photos.length||from===to)return;
    setPhotos(current=>{const next=[...current];const [photo]=next.splice(from,1);next.splice(to,0,photo);return next;});
  }
  function toggle(id:string){setPhotos(current=>current.map(photo=>photo.id===id?{...photo,homepage_priority:photo.homepage_priority===null?-1:null}:photo));}
  const selected=photos.filter(photo=>photo.homepage_priority!==null);

  return <div className="gallery-photo-order-form">
    <form id={formId} action={saveHomepageGalleryOrder}>
    <input type="hidden" name="album_id" value={albumId}/>
    <input type="hidden" name="order" value={JSON.stringify(photos.map(photo=>photo.id))}/>
    <input type="hidden" name="featured" value={JSON.stringify(selected.map(photo=>photo.id))}/>
    </form>
    <div className="gallery-photo-order-heading"><div><strong>Homepage photo order</strong><span>Drag a photo into place. The first selected photo leads the carousel.</span></div><span>{selected.length} selected</span></div>
    <div className="gallery-admin-images gallery-sortable-grid">
      {photos.map((photo,index)=>{
        const priority=selected.findIndex(item=>item.id===photo.id);
        return <article key={photo.id} className={`gallery-admin-image gallery-sortable-card${draggedId===photo.id?' is-dragging':''}`} onDragOver={event=>{if(draggedId)event.preventDefault();}} onDrop={event=>{event.preventDefault();const id=event.dataTransfer.getData('text/plain');const from=photos.findIndex(item=>item.id===id);move(from,index);setDraggedId(null);}}>
          <div className="gallery-sortable-photo">{photo.url&&<img src={photo.url} alt={photo.caption||'Society gallery photo'}/>}<button type="button" className="gallery-drag-handle" draggable aria-label={`Drag ${photo.caption||`photo ${index+1}`} to reorder`} onDragStart={event=>{event.dataTransfer.setData('text/plain',photo.id);event.dataTransfer.effectAllowed='move';setDraggedId(photo.id);}} onDragEnd={()=>setDraggedId(null)}>⠿ <span>Drag</span></button></div>
          <div className="gallery-sort-controls"><label><input type="checkbox" checked={photo.homepage_priority!==null} onChange={()=>toggle(photo.id)}/><span>On homepage</span></label><strong>{priority>=0?`Priority ${priority+1}`:'Not selected'}</strong><div><button type="button" aria-label={`Move photo ${index+1} earlier`} disabled={index===0} onClick={()=>move(index,index-1)}>↑</button><button type="button" aria-label={`Move photo ${index+1} later`} disabled={index===photos.length-1} onClick={()=>move(index,index+1)}>↓</button></div></div>
          <DeleteGalleryImageForm id={photo.id} caption={photo.caption}/>
        </article>;
      })}
    </div>
    <div className="gallery-photo-order-footer"><span>Photos are saved in this sequence; only selected photos appear on the homepage.</span><button className="button form-submit" type="submit" form={formId}>Save photo order <span aria-hidden="true">→</span></button></div>
  </div>;
}
