DROP POLICY "Visitors can submit enquiries" ON public.product_enquiries;

CREATE POLICY "Visitors can submit enquiries"
ON public.product_enquiries
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(btrim(sku)) BETWEEN 1 AND 80
  AND char_length(btrim(product_name)) BETWEEN 1 AND 200
  AND (size IS NULL OR char_length(size) <= 32)
  AND (color IS NULL OR char_length(color) <= 100)
  AND (price IS NULL OR (price >= 0 AND price <= 100000))
  AND lang IN ('ru', 'az')
  AND source IN ('card', 'modal')
);