export type RazorpayCheckoutResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type RazorpayCheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {name: string; email: string; contact: string};
  notes: Record<string, string>;
  config: {
    display: {
      blocks: Record<string, {name: string; instruments: {method: 'upi'|'card'|'netbanking'|'wallet'}[]}>;
      sequence: string[];
      preferences: {show_default_blocks: boolean};
    };
  };
  theme: {color: string};
  handler: (result: RazorpayCheckoutResult) => void;
  modal: {ondismiss: () => void};
};

export const societyCheckoutConfig:RazorpayCheckoutOptions['config']={
  display:{
    blocks:{
      society_methods:{
        name:'Popular payment methods',
        instruments:[{method:'upi'},{method:'card'},{method:'netbanking'},{method:'wallet'}],
      },
    },
    sequence:['block.society_methods'],
    preferences:{show_default_blocks:true},
  },
};

export type RazorpayCheckoutInstance = {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: {error?: {description?: string}}) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}
