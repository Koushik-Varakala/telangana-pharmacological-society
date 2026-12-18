import {PageIntro} from '@/components/page-intro';
import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {GalleryImageUploader} from '@/components/gallery-image-uploader';
import {DeleteGalleryAlbumForm} from '@/components/delete-gallery-forms';
import {GalleryAlbumForm} from '@/components/gallery-album-form';
import {GalleryPhotoOrder} from '@/components/gallery-photo-order';
import {saveHomepageGallerySettings} from '@/app/admin/actions';

export default async function AdminGallery({searchParams}:{searchParams:Promise<{open?:string}>}){
  const {open:openAlbumId}=await searchParams;
  let albums:any[]=[];
  let homepageLimit=7;
  let homepageAlbumId='';
  if(hasSupabaseConfig()){
    const db=await createSupabaseServerClient();
    const [{data},{data:settings}]=await Promise.all([
      db.from('gallery_albums').select('id,title,description,event_date,published,gallery_images(id,file_path,caption,homepage_priority)').order('event_date',{ascending:false}),
      db.from('site_settings').select('value').eq('key','homepage_gallery').maybeSingle(),
    ]);
    const configuredLimit=Number(settings?.value?.limit);
    if(Number.isInteger(configuredLimit)&&configuredLimit>=1&&configuredLimit<=20)homepageLimit=configuredLimit;
    if(typeof settings?.value?.album_id==='string')homepageAlbumId=settings.value.album_id;
    albums=await Promise.all((data||[]).map(async album=>({
      ...album,
      gallery_images:await Promise.all((album.gallery_images||[]).map(async (image:{id:string;file_path:string;caption:string|null})=>{
        const {data:signed}=await db.storage.from('society-public-assets').createSignedUrl(image.file_path,3600);
        return {...image,url:signed?.signedUrl||''};
      })),
    })));
  }
  return <>
    <PageIntro eyebrow="Admin / Gallery" title="Gallery albums" description="Create albums and upload Society-approved event images to private Supabase Storage."/>
    <section className="section"><div className="wrap gallery-admin-grid">
      <section className="homepage-gallery-settings"><span className="eyebrow">Homepage feature</span><h2>Photo carousel</h2><p>Choose a published album, select its homepage photos, and drag them into the order visitors will see.</p><form action={saveHomepageGallerySettings} className="homepage-gallery-limit-form"><label>Homepage album<select name="album_id" defaultValue={homepageAlbumId}><option value="">No album selected</option>{albums.filter(album=>album.published).map(album=><option value={album.id} key={album.id}>{album.title}</option>)}</select></label><label>Maximum photos<select name="limit" defaultValue={homepageLimit}>{Array.from({length:20},(_,index)=>index+1).map(count=><option value={count} key={count}>{count} {count===1?'photo':'photos'}</option>)}</select></label><button className="button form-submit">Save homepage gallery <span aria-hidden="true">→</span></button></form><small className="homepage-gallery-help">Open the chosen album, mark the photos to feature, and drag the first one to the top.</small></section>
      <section className="gallery-new-album"><h2>New album</h2><GalleryAlbumForm/></section>
      <section className="gallery-album-list"><h2>Albums <span>({albums.length})</span></h2>{albums.map(album=><details id={`gallery-album-${album.id}`} open={openAlbumId===album.id} className="admin-record gallery-admin-album" key={album.id}>
        <summary className="gallery-album-toggle"><span className="gallery-album-summary-copy"><span className="eyebrow">{album.published?'Published':'Draft'}{album.id===homepageAlbumId&&album.published?' · Homepage':''}</span><strong>{album.title}</strong><small>{album.gallery_images?.length||0} photos · {album.event_date||'Date not set'}</small></span><span className="gallery-album-toggle-label">Manage album <span aria-hidden="true">＋</span></span></summary>
        <div className="gallery-album-content"><div className="admin-record-controls"><span className="eyebrow">{album.published?'Published album':'Draft album'}</span><span>{album.event_date||'Date not set'}</span></div>
        <GalleryAlbumForm album={album}/>
        <GalleryImageUploader albumId={album.id}/>
        {album.gallery_images?.length>0&&<GalleryPhotoOrder albumId={album.id} images={album.gallery_images}/>}
        <DeleteGalleryAlbumForm id={album.id}/></div>
      </details>)}{!albums.length&&<div className="review-note">No albums yet.</div>}</section>
    </div></section>
  </>;
}
