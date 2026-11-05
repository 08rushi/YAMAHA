-- DEMO DATA ONLY — Unique Yamaha (Automobiles).
-- Run only after the staff_operational_workflows migration has been reviewed and applied.
-- All records below are fictitious and must not be treated as real customers, sales or payments.
begin;

-- Vehicle stock is already seeded in vehicle_inventory (DEMO- stock codes), so it is not repeated here.

insert into public.spare_parts(part_code,name,category,compatible_models,unit_price,stock_quantity,reorder_level,storage_location)
select p.part_code,p.name,p.category,p.compatible_models,p.unit_price,p.stock_quantity,p.reorder_level,p.storage_location
from (values
  ('DEMO-OIL-10W40','Yamalube 10W-40 Engine Oil','Lubricants',array['YZF-R15 V4','MT-15 V2','FZ-S FI V4'],450::numeric,18,5,'Rack A1'),
  ('DEMO-OIL-FILTER','Oil Filter Element','Filters',array['YZF-R15 V4','MT-15 V2'],180::numeric,3,5,'Rack A2'),
  ('DEMO-BRAKE-PAD','Front Disc Brake Pad Set','Brakes',array['YZF-R15 V4','MT-15 V2','Aerox 155'],620::numeric,2,4,'Rack B1'),
  ('DEMO-AIR-FILTER','Air Filter Element','Filters',array['FZ-S FI V4','YZF-R15 V4'],320::numeric,9,3,'Rack A3'),
  ('DEMO-CHAIN-KIT','Drive Chain & Sprocket Kit','Transmission',array['YZF-R15 V4','MT-15 V2'],1850::numeric,1,2,'Rack C1')
) as p(part_code,name,category,compatible_models,unit_price,stock_quantity,reorder_level,storage_location)
where not exists (select 1 from public.spare_parts s where s.part_code=p.part_code);

insert into public.service_appointments(customer_name,phone,model,service_date,service_slot,status,notes)
select v.customer_name,v.phone,v.model,v.service_date,v.service_slot,v.status,v.notes
from (values
  ('Rahul Deshmukh','9876543210','YZF-R15 V4',current_date,'10:00-11:00','confirmed','DEMO DATA - periodic service, engine oil and chain inspection.'),
  ('Sneha Kulkarni','9876543211','MT-15 V2',current_date,'11:00-12:00','requested','DEMO DATA - brake inspection and general check-up.'),
  ('Aditya Patil','9876543212','FZ-S FI V4',current_date + 1,'14:00-15:00','confirmed','DEMO DATA - scheduled periodic maintenance.')
) as v(customer_name,phone,model,service_date,service_slot,status,notes)
where not exists (
  select 1 from public.service_appointments a
  where a.phone=v.phone and a.service_date=v.service_date and a.service_slot=v.service_slot
);

-- Assign two generated job cards to the mechanic demo account; leave one available to claim.
update public.workshop_job_cards j
set assigned_mechanic = (select id from public.user_profiles where email='mechanic.demo@example.com' and role='mechanic' limit 1),
    priority = case when j.phone='9876543210' then 'high' else 'normal' end,
    updated_at = now()
where j.phone in ('9876543210','9876543212')
  and j.assigned_mechanic is null
  and exists (select 1 from public.user_profiles where email='mechanic.demo@example.com' and role='mechanic');

insert into public.finance_applications(customer_name,phone,email,vehicle_model,lender_name,requested_amount,down_payment,tenure_months,status,notes,created_by)
select f.customer_name,f.phone,f.email,f.vehicle_model,f.lender_name,f.requested_amount,f.down_payment,f.tenure_months,f.status,
       'DEMO DATA - illustrative finance application; no lender submission has occurred.',
       (select id from public.user_profiles where email='finance.demo@example.com' and role='finance_manager' limit 1)
from (values
  ('Kunal Joshi','9876543220','kunal.demo@example.com','YZF-R15 V4','Demo Finance Partner',145000::numeric,39900::numeric,36,'under_review'),
  ('Pooja Shah','9876543221','pooja.demo@example.com','Aerox 155','Demo Finance Partner',110000::numeric,39900::numeric,24,'documents_pending'),
  ('Nikhil More','9876543222','nikhil.demo@example.com','MT-15 V2','Demo Finance Partner',130000::numeric,39900::numeric,36,'approved')
) as f(customer_name,phone,email,vehicle_model,lender_name,requested_amount,down_payment,tenure_months,status)
where not exists (
  select 1 from public.finance_applications a where a.phone=f.phone and a.vehicle_model=f.vehicle_model
);

insert into public.invoices(invoice_number,customer_name,phone,invoice_type,status,issue_date,due_date,subtotal,tax_amount,total_amount,notes,created_by)
select i.invoice_number,i.customer_name,i.phone,i.invoice_type,i.status,i.issue_date,i.due_date,i.subtotal,i.tax_amount,i.total_amount,
       'DEMO DATA - sample invoice only; not a tax invoice or payment demand.',
       (select id from public.user_profiles where email='accounting.demo@example.com' and role='accounting_manager' limit 1)
from (values
  ('UYA-DEMO-2026-001','Rahul Deshmukh','9876543210','service','partially_paid',current_date - 2,current_date + 5,2500::numeric,450::numeric,2950::numeric),
  ('UYA-DEMO-2026-002','Sneha Kulkarni','9876543211','parts','issued',current_date - 1,current_date + 7,1800::numeric,324::numeric,2124::numeric),
  ('UYA-DEMO-2026-003','Aditya Patil','9876543212','service','paid',current_date - 5,current_date - 1,1200::numeric,216::numeric,1416::numeric)
) as i(invoice_number,customer_name,phone,invoice_type,status,issue_date,due_date,subtotal,tax_amount,total_amount)
where not exists (select 1 from public.invoices x where x.invoice_number=i.invoice_number);

insert into public.invoice_items(invoice_id,description,quantity,unit_price,tax_rate,line_total)
select i.id,v.description,v.quantity,v.unit_price,v.tax_rate,v.line_total
from (values
  ('UYA-DEMO-2026-001','Periodic service package',1::numeric,2500::numeric,18::numeric,2950::numeric),
  ('UYA-DEMO-2026-002','Brake pad and consumables',1::numeric,1800::numeric,18::numeric,2124::numeric),
  ('UYA-DEMO-2026-003','Engine oil and inspection',1::numeric,1200::numeric,18::numeric,1416::numeric)
) v(invoice_number,description,quantity,unit_price,tax_rate,line_total)
join public.invoices i on i.invoice_number=v.invoice_number
where not exists (select 1 from public.invoice_items x where x.invoice_id=i.id);

insert into public.payments(invoice_id,amount,payment_date,method,reference,status,notes,recorded_by)
select i.id,v.amount,v.payment_date,v.method,v.reference,'recorded',
       'DEMO DATA - sample receipt only; no real money was collected.',
       (select id from public.user_profiles where email='accounting.demo@example.com' and role='accounting_manager' limit 1)
from (values
  ('UYA-DEMO-2026-001',1000::numeric,current_date - 1,'upi','DEMO-UPI-001'),
  ('UYA-DEMO-2026-003',1416::numeric,current_date - 4,'cash','DEMO-CASH-003')
) v(invoice_number,amount,payment_date,method,reference)
join public.invoices i on i.invoice_number=v.invoice_number
where not exists (select 1 from public.payments p where p.reference=v.reference);

commit;
