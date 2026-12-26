export const topics = {
  enquiry:'Your consultant is available to discuss your enquiry.',
  ride:'Contact the showroom if you would like to arrange a test ride.',
  visit:'Contact the showroom to choose a time for your visit.',
};
export interface FollowUp { id?:string; due:string; topic:keyof typeof topics; pending?:boolean }
export const formatTime = (due:string) => new Date(due).toLocaleString('en-IN',{
  timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short',
})+' IST';
