import { supabase } from "./supabase-client.js";
import { getCurrentUser, getMyRole, logoutUser } from "./auth.js";
const $ = (s) => document.querySelector(s);
const statusEl = $("#adminStatus"), contentEl = $("#adminContent"), productListEl = $("#productList");
let currentRole = "customer";
function message(text, error = false) { statusEl.textContent = text; statusEl.className = error ? "status error" : "status"; }
function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function updateProductImagePreview() {
  const box=$("#productImagePreview"), raw=$("#productImage").value.trim();
  if(!box)return;
  box.replaceChildren();
  box.classList.remove("has-image");
  if(!raw){box.textContent="Image preview will appear here";return;}
  let url;
  try{url=new URL(raw);if(!["http:","https:"].includes(url.protocol))throw new Error("Invalid protocol");}
  catch{box.textContent="Enter a valid http(s) image URL to preview it.";return;}
  const img=document.createElement("img");
  img.alt="Product image preview";
  img.src=url.href;
  img.onload=()=>{box.classList.add("has-image");};
  img.onerror=()=>{box.classList.remove("has-image");box.textContent="Image could not be loaded. Check the image address.";};
  box.appendChild(img);
}
function resetForm() { $("#productForm").reset(); $("#productId").value = ""; $("#productFormTitle").textContent = "Add a product"; $("#saveProduct").textContent = "Save product"; updateProductImagePreview(); }
async function loadProducts() {
  const {data,error}=await supabase.from("products").select("id,name,brand,category,price,image,retailer_url,created_at,rank,rating,ram,storage,battery,display,processor,camera,front_camera,tag,flags,amazon_url,flipkart_url").order("created_at",{ascending:false}).limit(200);
  if(error){productListEl.textContent="Could not load products: "+error.message;return;}
  if(!data?.length){productListEl.textContent="No products in the database yet. Add the first product using the form above.";return;}
  productListEl.innerHTML='<table class="admin-table"><thead><tr><th>Product</th><th>Brand</th><th>Category</th><th>Price</th><th>Actions</th></tr></thead><tbody>'+
  data.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.brand)+'</td><td>'+esc(p.category)+'</td><td>'+(p.price==null?"—":"₹"+esc(p.price))+'</td><td><button class="admin-btn secondary" data-edit="'+esc(p.id)+'">Edit</button> <button class="admin-btn danger" data-delete="'+esc(p.id)+'">Delete</button></td></tr>').join("")+'</tbody></table>';
  productListEl.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{const p=data.find(x=>String(x.id)===b.dataset.edit);if(!p)return;$("#productId").value=p.id;$("#productName").value=p.name||"";$("#productBrand").value=p.brand||"";$("#productCategory").value=p.category||"";$("#productPrice").value=p.price??"";$("#productImage").value=p.image||"";updateProductImagePreview();$("#productUrl").value=p.retailer_url||p.amazon_url||"";$("#productFlipkartUrl").value=p.flipkart_url||"";$("#productRank").value=p.rank??"";$("#productRating").value=p.rating??"";$("#productRam").value=p.ram??"";$("#productStorage").value=p.storage??"";$("#productBattery").value=p.battery??"";$("#productDisplay").value=p.display||"";$("#productProcessor").value=p.processor||"";$("#productCamera").value=p.camera||"";$("#productFrontCamera").value=p.front_camera||"";$("#productTag").value=p.tag||"";$("#productFlags").value=Array.isArray(p.flags)?p.flags.join(", "):"";$("#productFormTitle").textContent="Edit product";$("#saveProduct").textContent="Update product";window.scrollTo({top:0,behavior:"smooth"});}));
  productListEl.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",async()=>{const p=data.find(x=>String(x.id)===b.dataset.delete);if(!p||!confirm('Delete "'+p.name+'"? This cannot be undone.'))return;b.disabled=true;const {error:e}=await supabase.from("products").delete().eq("id",p.id);if(e){message("Delete failed: "+e.message,true);b.disabled=false;}else{message("Product deleted.");await loadProducts();}}));
}
async function loadAdmins() {
  if(currentRole!=="super_admin"){$("#adminListSection").classList.add("hidden");$("#adminForm").classList.add("hidden");$("#adminHelp").textContent="You have product-management access. Only the Super Admin can manage other admins.";return;}
  const {data,error}=await supabase.rpc("webi_list_admins");
  if(error){$("#adminHelp").textContent="Could not load admins: "+error.message;return;}
  $("#adminListSection").classList.remove("hidden");
  $("#adminList").innerHTML='<table class="admin-table"><thead><tr><th>Email</th><th>Role</th><th>Action</th></tr></thead><tbody>'+
  (data||[]).map(a=>'<tr><td>'+esc(a.email)+'</td><td>'+esc(a.role)+'</td><td>'+(a.role==="super_admin"?"Protected":'<button class="admin-btn danger" data-demote="'+esc(a.email)+'">Remove Admin</button>')+'</td></tr>').join("")+'</tbody></table>';
  $("#adminList").querySelectorAll("[data-demote]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Remove admin access from "+b.dataset.demote+"?"))return;b.disabled=true;const {error:e}=await supabase.rpc("webi_set_admin_role",{target_email:b.dataset.demote,new_role:"customer"});if(e){message("Could not remove admin: "+e.message,true);b.disabled=false;}else{message("Admin access removed.");await loadAdmins();}}));
}
$("#productForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("#productId").value;const retailerUrl=$("#productUrl").value.trim()||null;const product={name:$("#productName").value.trim(),brand:$("#productBrand").value.trim()||null,category:$("#productCategory").value.trim()||null,price:$("#productPrice").value===""?null:Number($("#productPrice").value),image:$("#productImage").value.trim()||null,retailer_url:retailerUrl,amazon_url:retailerUrl,flipkart_url:$("#productFlipkartUrl").value.trim()||null,rank:$("#productRank").value===""?null:Number($("#productRank").value),rating:$("#productRating").value===""?null:Number($("#productRating").value),ram:$("#productRam").value===""?null:Number($("#productRam").value),storage:$("#productStorage").value===""?null:Number($("#productStorage").value),battery:$("#productBattery").value===""?null:Number($("#productBattery").value),display:$("#productDisplay").value.trim()||null,processor:$("#productProcessor").value.trim()||null,camera:$("#productCamera").value.trim()||null,front_camera:$("#productFrontCamera").value.trim()||null,tag:$("#productTag").value.trim()||null,flags:$("#productFlags").value.split(",").map(x=>x.trim()).filter(Boolean)};$("#saveProduct").disabled=true;const result=id?await supabase.from("products").update(product).eq("id",Number(id)):await supabase.from("products").insert(product);$("#saveProduct").disabled=false;if(result.error){message("Could not save product: "+result.error.message,true);return;}message(id?"Product updated.":"Product added.");resetForm();await loadProducts();});
$("#cancelEdit").addEventListener("click",resetForm);\n$("#productImage").addEventListener("input",updateProductImagePreview);
$("#adminForm").addEventListener("submit",async e=>{e.preventDefault();if(currentRole!=="super_admin")return;const email=$("#adminEmail").value.trim();const {error}=await supabase.rpc("webi_set_admin_role",{target_email:email,new_role:"admin"});if(error){message("Could not add admin: "+error.message,true);return;}$("#adminForm").reset();message("Admin access granted to "+email+".");await loadAdmins();});
$("#signOut").addEventListener("click",()=>logoutUser());
async function init(){const user=await getCurrentUser();if(!user){location.replace("login.html");return;}try{currentRole=await getMyRole();}catch(e){message("Could not verify your role: "+e.message,true);return;}if(!["admin","super_admin"].includes(currentRole)){message("Access denied. This page is only for Webi administrators.",true);return;}message("Signed in as "+user.email+" · "+currentRole.replace("_"," "));contentEl.classList.remove("hidden");await Promise.all([loadProducts(),loadAdmins()]);}

// Universal CSV bulk import/export. Imports are insert-only: existing records are never overwritten.
const BULK_COLUMNS = ["catalog_key","name","brand","category","price","image","retailer_url","amazon_url","flipkart_url","rank","rating","ram","storage","battery","display","processor","camera","front_camera","tag","flags"];
let bulkRows = [];
let bulkReady = [];
let bulkIssues = [];
const bulkStatus = $("#bulkStatus"), bulkPreview = $("#bulkPreview"), bulkConfirm = $("#confirmBulkImport");
function bulkMessage(text, error=false){bulkStatus.textContent=text;bulkStatus.className=error?"status error":"status";bulkStatus.classList.remove("hidden");}
function csvCell(v){const s=Array.isArray(v)?v.join(";"):String(v??"");return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function downloadCsv(filename, rows, columns=BULK_COLUMNS){
  const csv=[columns.join(","),...rows.map(row=>columns.map(k=>csvCell(row[k])).join(","))].join("\r\n");
  const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
function parseCsv(text){
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const ch=text[i];
    if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}
    else if(ch==='"'&&cell==="")quoted=true;
    else if(ch===","){row.push(cell);cell="";}
    else if(ch==="\n"){row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()!==""))rows.push(row);row=[];cell="";}
    else cell+=ch;
  }
  if(quoted)throw new Error("CSV has an unclosed quotation mark.");
  if(cell!==""||row.length){row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()!==""))rows.push(row);}
  if(!rows.length)throw new Error("The CSV file is empty.");
  const headers=rows.shift().map((h,i)=>String(h||"").replace(/^\uFEFF/,"").trim().toLowerCase().replace(/[\s-]+/g,"_"));
  if(new Set(headers).size!==headers.length)throw new Error("CSV has duplicate column headings.");
  return rows.map((cells,index)=>({line:index+2,values:Object.fromEntries(headers.map((h,i)=>[h,(cells[i]??"").trim()]))}));
}
function slugKey(p){return [p.category,p.brand,p.name].filter(Boolean).join("-").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,180);}
function normalizeProductRow(record){
  const v=record.values,errors=[];
  const p={};
  for(const k of BULK_COLUMNS)p[k]=v[k]??"";
  p.name=String(v.name||"").trim();p.brand=String(v.brand||"").trim()||null;p.category=String(v.category||"").trim();
  if(!p.name)errors.push("name is required");if(!p.category)errors.push("category is required");
  const numberFields=["price","rank","rating","ram","storage","battery"];
  for(const k of numberFields){const raw=String(v[k]??"").trim();if(!raw){p[k]=null;continue;}const n=Number(raw);if(!Number.isFinite(n)||n<0)errors.push(k+" must be a valid non-negative number");else p[k]=n;}
  if(p.rating!==null&&p.rating>5)errors.push("rating must be between 0 and 5");
  for(const k of ["image","retailer_url","amazon_url","flipkart_url"]){const raw=String(v[k]||"").trim();p[k]=raw||null;if(raw){try{const u=new URL(raw);if(!["http:","https:"].includes(u.protocol))throw new Error();}catch{errors.push(k+" must be a valid http(s) URL");}}}
  for(const k of ["display","processor","camera","front_camera","tag"]){p[k]=String(v[k]||"").trim()||null;}
  p.flags=String(v.flags||"").split(";").map(x=>x.trim()).filter(Boolean);
  p.catalog_key=String(v.catalog_key||"").trim()||slugKey(p);
  if(!p.catalog_key)errors.push("could not generate catalog_key");
  return {line:record.line,product:p,errors};
}
function keyFor(p){return [p.name,p.brand||"",p.category||""].map(v=>String(v).trim().toLowerCase()).join("|");}
function showBulkPreview(){
  const good=bulkRows.filter(r=>!r.errors.length&&!r.duplicate);
  const duplicates=bulkRows.filter(r=>r.duplicate);
  const bad=bulkRows.filter(r=>r.errors.length);
  bulkReady=good.map(r=>r.product);
  const preview=bulkRows.slice(0,30);
  const rows=preview.map(r=>'<tr><td>'+r.line+'</td><td>'+esc(r.product.name)+'</td><td>'+esc(r.product.category)+'</td><td>'+esc(r.product.brand||"—")+'</td><td class="'+(r.errors.length||r.duplicate?"bulk-bad":"bulk-good")+'">'+(r.errors.length?"Error":r.duplicate?"Duplicate":"Ready")+'</td></tr>').join("");
  const details=bulkIssues.length?'<div class="bulk-errors">'+bulkIssues.map(esc).join("<br>")+'</div>':"";
  bulkPreview.innerHTML='<div class="bulk-summary"><span>'+bulkRows.length+' rows found</span><span class="bulk-good">'+good.length+' ready</span><span>'+duplicates.length+' duplicates skipped</span><span class="bulk-bad">'+bad.length+' invalid</span></div><table class="bulk-table"><thead><tr><th>CSV line</th><th>Product</th><th>Category</th><th>Brand</th><th>Result</th></tr></thead><tbody>'+rows+'</tbody></table>'+(bulkRows.length>30?'<p class="muted" style="padding:8px 12px">Showing first 30 rows in preview; all rows will be considered.</p>':"")+details;
  bulkPreview.classList.remove("hidden");bulkConfirm.disabled=good.length===0;
  bulkConfirm.textContent=good.length?"Import "+good.length+" valid products":"No valid new products to import";
}
async function prepareBulkImport(file){
  bulkRows=[];bulkReady=[];bulkIssues=[];bulkConfirm.disabled=true;bulkPreview.classList.add("hidden");
  if(!file)return;
  if(!/\.csv$/i.test(file.name)){bulkMessage("Please select a .csv file.",true);return;}
  if(file.size>2*1024*1024){bulkMessage("File is larger than 2 MB. Split it into smaller CSV files.",true);return;}
  try{
    const records=parseCsv(await file.text());
    if(records.length>5000)throw new Error("Maximum 5,000 product rows per upload. Split the file into smaller batches.");
    const required=["name","category"];
    const headerLine=String(await file.text()).split(/\r?\n/,1)[0].replace(/^\uFEFF/,"").toLowerCase();
    for(const h of required)if(!headerLine.split(",").map(x=>x.trim().replace(/[\s-]+/g,"_")).includes(h))throw new Error("Missing required column: "+h);
    const normalized=records.map(normalizeProductRow);
    const existingProducts=[];let existingOffset=0;
    while(true){
      const existingResult=await supabase.from("products").select("id,name,brand,category,catalog_key").order("id",{ascending:true}).range(existingOffset,existingOffset+999);
      if(existingResult.error)throw new Error("Could not check existing products for duplicates: "+existingResult.error.message);
      existingProducts.push(...(existingResult.data||[]));
      if(!existingResult.data||existingResult.data.length<1000)break;
      existingOffset+=1000;
    }
    const existingKeys=new Set(existingProducts.map(p=>keyFor(p)));
    const existingCatalog=new Set(existingProducts.map(p=>String(p.catalog_key||"").toLowerCase()).filter(Boolean));
    const fileKeys=new Set(),fileCatalog=new Set();
    bulkRows=normalized.map(r=>{
      const cat=String(r.product.catalog_key||"").toLowerCase(),key=keyFor(r.product);
      const duplicate=!r.errors.length&&(existingCatalog.has(cat)||existingKeys.has(key)||fileCatalog.has(cat)||fileKeys.has(key));
      if(!r.errors.length){fileCatalog.add(cat);fileKeys.add(key);}
      if(r.errors.length)bulkIssues.push("Line "+r.line+": "+r.errors.join(", "));
      else if(duplicate)bulkIssues.push("Line "+r.line+": duplicate product skipped (same catalogue key or name/brand/category).");
      return {...r,duplicate};
    });
    bulkMessage("Preview ready. Nothing has been saved yet. Review the rows, then confirm the import.");
    showBulkPreview();
  }catch(e){bulkMessage(e.message||"Could not read this CSV file.",true);}
}
async function runBulkImport(){
  if(!bulkReady.length)return;
  if(!confirm("Import "+bulkReady.length+" new products? Existing products will not be changed."))return;
  bulkConfirm.disabled=true;bulkConfirm.textContent="Importing…";
  let inserted=0,failed=[];
  for(let i=0;i<bulkReady.length;i+=50){
    const batch=bulkReady.slice(i,i+50);
    const {data,error}=await supabase.from("products").insert(batch).select("id");
    if(error){
      for(const p of batch){const one=await supabase.from("products").insert(p).select("id").maybeSingle();if(one.error)failed.push(p.name+": "+one.error.message);else inserted++;}
    }else inserted+=(data||[]).length;
  }
  bulkConfirm.textContent="Import complete";bulkMessage("Import finished: "+inserted+" added, "+failed.length+" failed. Existing products were not overwritten.",failed.length>0);
  bulkReady=[];bulkConfirm.disabled=true;bulkConfirm.textContent="Import complete";
  if(failed.length){bulkIssues=failed.slice(0,100);bulkPreview.insertAdjacentHTML("beforeend",'<div class="bulk-errors"><strong>Rows that could not be imported:</strong><br>'+bulkIssues.map(esc).join("<br>")+'</div>');}
  await loadProducts();
  if(!failed.length){$("#bulkCsvFile").value="";bulkRows=[];bulkPreview.classList.add("hidden");}
}
async function exportAllProducts(){
  bulkMessage("Preparing product export…");
  const all=[];let start=0;
  while(true){const {data,error}=await supabase.from("products").select(BULK_COLUMNS.join(",")).order("id",{ascending:true}).range(start,start+499);if(error){bulkMessage("Export failed: "+error.message,true);return;}all.push(...(data||[]));if(!data||data.length<500)break;start+=500;}
  downloadCsv("webi-products-export-"+new Date().toISOString().slice(0,10)+".csv",all);
  bulkMessage("Export ready: "+all.length+" products downloaded.");
}
$("#downloadCsvTemplate").addEventListener("click",()=>downloadCsv("webi-product-import-template.csv",[],BULK_COLUMNS));
$("#exportProductsCsv").addEventListener("click",exportAllProducts);
$("#bulkCsvFile").addEventListener("change",e=>prepareBulkImport(e.target.files?.[0]));
$("#confirmBulkImport").addEventListener("click",runBulkImport);
$("#clearBulkImport").addEventListener("click",()=>{$("#bulkCsvFile").value="";bulkRows=[];bulkReady=[];bulkIssues=[];bulkPreview.classList.add("hidden");bulkStatus.classList.add("hidden");bulkConfirm.disabled=true;bulkConfirm.textContent="Import valid products";});

init();
