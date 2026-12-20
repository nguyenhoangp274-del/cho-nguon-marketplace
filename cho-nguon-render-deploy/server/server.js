const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || __dirname;
fs.mkdirSync(DATA_DIR, { recursive: true });
const DATA = path.join(DATA_DIR, 'data.json');
const publicDir = path.join(__dirname, '..', 'public');

app.set('trust proxy', 1); // Render terminates HTTPS at its proxy
app.use(express.json({limit:'2mb'}));
app.use(session({
  name:'choNguon.sid',
  secret:process.env.SESSION_SECRET || 'change-this-secret-before-deploying',
  resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:1000*60*60*24}
}));

const seedProducts = [
 {id:1,name:'Tai nghe Bluetooth không dây',category:'Điện tử',price:289000,moq:2,supplier:'Công nghệ Minh Phát',icon:'🎧',tag:'Bán chạy',desc:'Tai nghe không dây thiết kế gọn nhẹ.'},
 {id:2,name:'Đồng hồ thông minh đa năng',category:'Điện tử',price:459000,moq:5,supplier:'Tech World Việt Nam',icon:'⌚',tag:'Xu hướng',desc:'Đồng hồ thông minh với nhiều tiện ích.'},
 {id:3,name:'Áo thun cotton basic',category:'Thời trang',price:125000,moq:10,supplier:'May mặc An Nhiên',icon:'👕',tag:'Giá tốt',desc:'Áo thun phong cách tối giản.'},
 {id:4,name:'Balo laptop chống nước',category:'Thời trang',price:320000,moq:3,supplier:'Phụ kiện Thành Đạt',icon:'🎒',tag:'Nổi bật',desc:'Balo nhiều ngăn tiện dụng.'},
 {id:5,name:'Đèn bàn LED hiện đại',category:'Nhà cửa',price:195000,moq:4,supplier:'Gia dụng Ánh Dương',icon:'💡',tag:'Mới',desc:'Đèn bàn LED kiểu dáng hiện đại.'},
 {id:6,name:'Ghế làm việc công thái học',category:'Nhà cửa',price:1890000,moq:1,supplier:'Nội thất Tân Tiến',icon:'🪑',tag:'Cao cấp',desc:'Ghế làm việc có thể điều chỉnh.'}
];
function read(){try{return JSON.parse(fs.readFileSync(DATA,'utf8'))}catch{return {users:[],products:seedProducts,orders:[],design:null}}}
function write(db){fs.writeFileSync(DATA,JSON.stringify(db,null,2))}
function hash(pw,salt=crypto.randomBytes(16).toString('hex')){return {salt,hash:crypto.scryptSync(pw,salt,64).toString('hex')}}
function check(pw,u){return crypto.timingSafeEqual(Buffer.from(hash(pw,u.salt).hash,'hex'),Buffer.from(u.hash,'hex'))}
function userView(u){return {id:u.id,name:u.name,email:u.email,role:u.role}}
function auth(req,res,next){if(!req.session.user)return res.status(401).json({error:'Vui lòng đăng nhập'});next()}
function admin(req,res,next){if(!req.session.user||req.session.user.role!=='admin')return res.status(403).json({error:'Bạn không có quyền quản trị'});next()}
let db=read();
if(!db.users.some(u=>u.email==='admin@chonguon.local')){const p=hash(process.env.ADMIN_PASSWORD||'Admin@12345');db.users.push({id:crypto.randomUUID(),name:'Quản trị viên',email:'admin@chonguon.local',...p,role:'admin',createdAt:new Date().toISOString()});write(db)}
app.get('/api/health',(req,res)=>res.json({ok:true}));
app.post('/api/auth/register',(req,res)=>{const {name,email,password}=req.body||{};if(!name||!email||!password||password.length<8)return res.status(400).json({error:'Vui lòng nhập đủ thông tin; mật khẩu tối thiểu 8 ký tự'});if(db.users.some(u=>u.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:'Email đã được sử dụng'});const p=hash(password),u={id:crypto.randomUUID(),name,email:email.toLowerCase(),...p,role:'customer',createdAt:new Date().toISOString()};db.users.push(u);write(db);req.session.user=userView(u);res.json({user:userView(u)})});
app.post('/api/auth/login',(req,res)=>{const {email,password}=req.body||{};const u=db.users.find(x=>x.email.toLowerCase()===String(email||'').toLowerCase());if(!u||!check(String(password||''),u))return res.status(401).json({error:'Email hoặc mật khẩu không chính xác'});req.session.user=userView(u);res.json({user:userView(u)})});
app.get('/api/auth/me',(req,res)=>res.json({user:req.session.user||null}));
app.post('/api/auth/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/products',(req,res)=>res.json(db.products));
app.post('/api/admin/products',admin,(req,res)=>{const p={...req.body,id:crypto.randomUUID()};db.products.unshift(p);write(db);res.json(p)});
app.put('/api/admin/products/:id',admin,(req,res)=>{db.products=db.products.map(p=>String(p.id)===req.params.id?{...p,...req.body,id:p.id}:p);write(db);res.json({ok:true})});
app.delete('/api/admin/products/:id',admin,(req,res)=>{db.products=db.products.filter(p=>String(p.id)!==req.params.id);write(db);res.json({ok:true})});
app.post('/api/orders',auth,(req,res)=>{const {items,address,phone,name,note}=req.body||{};if(!Array.isArray(items)||!items.length||!address||!phone||!name)return res.status(400).json({error:'Thiếu thông tin đặt hàng'});let total=0;const lines=[];for(const i of items){const p=db.products.find(x=>String(x.id)===String(i.id));if(!p||!Number.isInteger(i.qty)||i.qty<1)return res.status(400).json({error:'Sản phẩm hoặc số lượng không hợp lệ'});total+=p.price*i.qty;lines.push({id:p.id,name:p.name,price:p.price,qty:i.qty})}const o={id:crypto.randomUUID().slice(0,8).toUpperCase(),userId:req.session.user.id,email:req.session.user.email,name,phone,address,note,items:lines,total,status:'Chờ xác nhận',date:new Date().toISOString()};db.orders.unshift(o);write(db);res.json(o)});
app.get('/api/orders',auth,(req,res)=>res.json(db.orders.filter(o=>req.session.user.role==='admin'||o.userId===req.session.user.id)));
app.get('/api/admin/users',admin,(req,res)=>res.json(db.users.map(userView)));
app.patch('/api/admin/orders/:id',admin,(req,res)=>{const o=db.orders.find(x=>x.id===req.params.id);if(!o)return res.status(404).json({error:'Không tìm thấy đơn'});o.status=req.body.status;write(db);res.json(o)});
app.get('/api/design', (req,res)=>res.json(db.design||null));
app.put('/api/design',admin,(req,res)=>{db.design=req.body;write(db);res.json({ok:true})});
app.get('/api/site-config',(req,res)=>res.json(db.design||null));
app.use(express.static(publicDir));
app.get('*',(req,res)=>res.sendFile(path.join(publicDir,'index.html')));
app.listen(PORT,()=>console.log(`Chợ Nguồn đang chạy tại http://localhost:${PORT}`));
