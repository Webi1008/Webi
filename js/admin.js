import { supabase } from "./supabase-client.js";
import { getCurrentUser, getMyRole, logoutUser } from "./auth.js";
const $ = (s) => document.querySelector(s);
const statusEl = $("#adminStatus"), contentEl = $("#adminContent"), productListEl = $("#productList");
let currentRole = "customer";
function message(text, error = false) { statusEl.textContent = text; statusEl.className = error ? "status error" : "status"; }
function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function resetForm() { $("#productForm").reset(); $("#productId").value = ""; $("#productFormTitle").textContent = "Add a product"; $("#saveProduct").textContent = "Save product"; }
async function loadProducts() {
  const {data,error}=await supabase.from("products").select("id,name,brand,category,price,image,retailer_url,created_at").order("created_at",{ascending:false}).limit(200);
  if(error){productListEl.textContent="Could not load products: "+error.message;return;}
  if(!data?.length){productListEl.textContent="No products in the database yet. Add the first product using the form above.";return;}
  productListEl.innerHTML='<table class="admin-table"><thead><tr><th>Product</th><th>Brand</th><th>Category</th><th>Price</th><th>Actions</th></tr></thead><tbody>'+
  data.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.brand)+'</td><td>'+esc(p.category)+'</td><td>'+(p.price==null?"—":"₹"+esc(p.price))+'</td><td><button class="admin-btn secondary" data-edit="'+esc(p.id)+'">Edit</button> <button class="admin-btn danger" data-delete="'+esc(p.id)+'">Delete</button></td></tr>').join("")+'</tbody></table>';
  productListEl.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>{const p=data.find(x=>String(x.id)===b.dataset.edit);if(!p)return;$("#productId").value=p.id;$("#productName").value=p.name||"";$("#productBrand").value=p.brand||"";$("#productCategory").value=p.category||"";$("#productPrice").value=p.price??"";$("#productImage").value=p.image||"";$("#productUrl").value=p.retailer_url||"";$("#productFormTitle").textContent="Edit product";$("#saveProduct").textContent="Update product";window.scrollTo({top:0,behavior:"smooth"});}));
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
$("#productForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("#productId").value;const product={name:$("#productName").value.trim(),brand:$("#productBrand").value.trim()||null,category:$("#productCategory").value.trim()||null,price:$("#productPrice").value===""?null:Number($("#productPrice").value),image:$("#productImage").value.trim()||null,retailer_url:$("#productUrl").value.trim()||null};$("#saveProduct").disabled=true;const result=id?await supabase.from("products").update(product).eq("id",Number(id)):await supabase.from("products").insert(product);$("#saveProduct").disabled=false;if(result.error){message("Could not save product: "+result.error.message,true);return;}message(id?"Product updated.":"Product added.");resetForm();await loadProducts();});
$("#cancelEdit").addEventListener("click",resetForm);
$("#adminForm").addEventListener("submit",async e=>{e.preventDefault();if(currentRole!=="super_admin")return;const email=$("#adminEmail").value.trim();const {error}=await supabase.rpc("webi_set_admin_role",{target_email:email,new_role:"admin"});if(error){message("Could not add admin: "+error.message,true);return;}$("#adminForm").reset();message("Admin access granted to "+email+".");await loadAdmins();});
$("#signOut").addEventListener("click",()=>logoutUser());
async function init(){const user=await getCurrentUser();if(!user){location.replace("login.html");return;}try{currentRole=await getMyRole();}catch(e){message("Could not verify your role: "+e.message,true);return;}if(!["admin","super_admin"].includes(currentRole)){message("Access denied. This page is only for Webi administrators.",true);return;}message("Signed in as "+user.email+" · "+currentRole.replace("_"," "));contentEl.classList.remove("hidden");await Promise.all([loadProducts(),loadAdmins()]);}
init();
