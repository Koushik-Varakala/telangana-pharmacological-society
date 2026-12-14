'use client';
import {deleteEventRegistration} from '@/app/admin/actions';

export function DeleteEventRegistrationForm({id}:{id:string}){
  return <form action={deleteEventRegistration} onSubmit={event=>{if(!window.confirm('Permanently delete this unpaid registration? This cannot be undone.'))event.preventDefault()}}>
    <input type="hidden" name="id" value={id}/>
    <button className="admin-delete-button" type="submit">Delete unpaid entry</button>
  </form>;
}
