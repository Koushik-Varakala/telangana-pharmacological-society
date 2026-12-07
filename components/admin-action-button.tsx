import type {ReactNode} from 'react';

type Props={children:ReactNode;kind:'review'|'payment'|'email'};

export function AdminActionButton({children,kind}:Props){
  return <button className={`admin-action-button admin-action-button--${kind}`}>
    {children}
  </button>;
}
