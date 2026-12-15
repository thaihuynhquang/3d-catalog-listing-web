const fs=require('fs');const d=require('./arch-input.json');
const L=[
{id:'layer:app-shell',name:'Khung ứng dụng',description:'Điểm vào React, cấu hình TanStack Router, bố cục chung (Layout, RouteError, StatusBadge), CSS toàn cục và trang HTML gốc của Oak & Atlas.',nodeIds:[]},
{id:'layer:catalog',name:'Tính năng Catalog',description:'Trang danh mục nội thất với tìm kiếm debounce, lưới ảo hóa bằng TanStack Virtual, tính toán bố cục lưới và khôi phục vị trí cuộn.',nodeIds:[]},
{id:'layer:product',name:'Tính năng Chi tiết sản phẩm',description:'Trang chi tiết sản phẩm với trình xem 360°, tải và giải mã frame ảnh, tóm tắt asset và nút khởi chạy job xử lý.',nodeIds:[]},
{id:'layer:jobs',name:'Tính năng Jobs',description:'Trang theo dõi job xử lý asset với polling trạng thái, lưu trữ job đã xong và badge điều hướng hiển thị số job đang chạy.',nodeIds:[]},
{id:'layer:core',name:'Thư viện lõi',description:'API client gọi backend Phiro mock, cấu hình QueryClient của TanStack Query, các kiểu dữ liệu dùng chung và hook useDebouncedValue.',nodeIds:[]},
{id:'layer:test',name:'Kiểm thử',description:'Unit test và integration test bằng Vitest/Testing Library cùng hạ tầng test: MSW server, fixtures, hàm render bọc provider và file setup.',nodeIds:[]},
{id:'layer:config',name:'Cấu hình & Tài liệu',description:'Cấu hình build Vite, TypeScript, oxlint, biến môi trường mẫu, package.json và README hướng dẫn chạy dự án.',nodeIds:[]},
{id:'layer:infrastructure',name:'Hạ tầng triển khai',description:'Dockerfile multi-stage, docker-compose và template nginx dùng để build và phục vụ bản frontend tĩnh trong container.',nodeIds:[]}];
const by=Object.fromEntries(L.map(l=>[l.id,l]));
for(const n of d.fileNodes){const p=n.filePath;let k;
if(n.type==='service'||p.startsWith('docker/'))k='layer:infrastructure';
else if(n.type==='config'||n.type==='document'||p==='vite.config.ts')k='layer:config';
else if(/\.test\.tsx?$/.test(p)||p.startsWith('src/test/'))k='layer:test';
else if(p.startsWith('src/features/catalog/'))k='layer:catalog';
else if(p.startsWith('src/features/product/'))k='layer:product';
else if(p.startsWith('src/features/jobs/'))k='layer:jobs';
else if(p.startsWith('src/lib/'))k='layer:core';
else k='layer:app-shell';
by[k].nodeIds.push(n.id);}
const tot=L.reduce((s,l)=>s+l.nodeIds.length,0);if(tot!==d.fileNodes.length||L.some(l=>!l.nodeIds.length))throw new Error('bad');
fs.writeFileSync(process.argv[2],JSON.stringify(L,null,2));
for(const l of L)console.log(l.id,l.nodeIds.length,l.nodeIds.join(' '));
