import json,pathlib
root=pathlib.Path('.')
sources={
 'airport':'https://english.beijing.gov.cn/specials/beijingservice/pek/trafficsix/',
 'metro':'https://english.beijing.gov.cn/travellinginbeijing/transportation/airport/202005/t20200516_1899219.html?v=jt',
 'hutong':'https://english.beijing.gov.cn/travellinginbeijing/routes/202609/t20260901_4844980.html',
 'beihai':'https://english.beijing.gov.cn/specials/parktours/guidevisitors/beihaipark/',
 'palace':'https://intl.dpm.org.cn/explore'
}
def npc(id,x,y,name,profession,msg,look='npc'):
 return (id,'npc',x,y,{'label':name,'role':profession,'message':msg,'look':look})
def item(id,x,y,label,msg):
 return (id,'object',x,y,{'label':label,'message':msg})
def exit(id,x,y,label,target):
 return(id,'portal',x,y,{'label':label,'message':label,'target':target})
def prop(id,kind,x,y,look=None):
 return(id,kind,x,y,{'look':look} if look else {})
specs=[
('pek-arrivals','Sân bay Thủ đô Bắc Kinh','SẢNH ĐẾN · PEK','airport',sources['airport'],16,12,(8,8),[(2,14,2,10)],[
 prop('terminal','building',3.3,4.0,'terminal'),prop('carousel','pond',10.1,5.1,'luggage'),prop('planter','tree',13,9),
 npc('mei',6.25,5.7,'Lý Mai','Nhân viên sân bay','Chào bạn đến Bắc Kinh. Xem khu hướng dẫn hành lý rồi đi theo biển Airport Express.'),
 npc('zhang',11.3,7.6,'Trương Ninh','Nhân viên nhập cảnh','Hãy chuẩn bị hộ chiếu trong trò chơi. Khu nhập cảnh thực tế có quy trình riêng.','player-dusk'),
 npc('liu',12.2,9.4,'Lưu Dương','Tài xế taxi','Ga Airport Express là một lựa chọn để vào thành phố. Trên bản đồ này bạn có thể vào ga qua cổng xanh.','player-moss'),
 item('bags-info',9.8,6.7,'Biển nhận hành lý','Kiểm tra hành lý trong Túi đồ. Tại sân bay thật, hãy xem màn hình chuyến bay.'),
 exit('express-gate',4.8,6.9,'Xuống Airport Express','dongzhimen'),exit('taxi',13.8,8.1,'Đi taxi đến Đông Thành','dongcheng')]),
('dongzhimen','Ga Đông Trực Môn','AIRPORT EXPRESS · DONGZHIMEN','metro',sources['metro'],16,11,(8.2,7.6),[(1,15,4,9),(4,14,2,4)],[
 prop('train','building',7.1,3.3,'train'),prop('rail','fence',10.2,4.0),prop('rail-2','fence',11.6,3.8),
 npc('he',10,6.7,'Hà Bình','Nhân viên bán vé','Tuyến Airport Express nối sân bay Thủ đô với Đông Trực Môn. Đi theo Cửa ra phố Đông Thành để khám phá.','player-dusk'),
 item('metro-sign',6.0,6.8,'Sơ đồ ga','Bản đồ trong game thể hiện kết nối rút gọn, không thay thế sơ đồ giao thông chính thức.'),
 exit('back-airport',4.0,8.1,'Về sân bay','pek-arrivals'),exit('east-street',12.3,7.2,'Ra phố Đông Thành','dongcheng')]),
('dongcheng','Phố Đông Thành','ĐƯỜNG PHỐ · DONGCHENG','street',sources['hutong'],17,14,(8.3,8.0),[(2,15,6,10),(6,11,2,13)],[
 prop('tower','building',4.3,4.9,'streetfront'),prop('lamp-street','lamp',11.6,7),prop('tree-street','tree',14.5,7),prop('lamp-two','lamp',4.6,9.7),
 npc('li',9.3,6,'Lý Văn','Người dân','Bạn có thể đi bộ vào Hutong hoặc ghé khách sạn. Khu vực phía bắc dẫn đi công viên.','player-moss'),
 item('placard',7.2,8.7,'Biển phố','Mở Bản đồ hành trình để xem các lối đi nối với phố.'),
 exit('back-metro',3.2,9.2,'Về ga Đông Trực Môn','dongzhimen'),exit('taxi-to-pek',3.1,6.5,'Đi taxi về sân bay','pek-arrivals'),exit('to-hutong',6.2,3.6,'Vào ngõ Hutong','hutong'),exit('to-hotel',11.5,4.7,'Đến khách sạn','hotel'),exit('to-shop',13.3,10.4,'Vào cửa hàng tiện lợi','convenience'),exit('to-park',9.3,11.9,'Đến công viên Bắc Hải','beihai')]),
('hutong','Ngõ Hutong','KHU PHỐ CŨ · ĐÔNG THÀNH','hutong',sources['hutong'],14,13,(5.2,8.1),[(2,11,7,10),(5,9,3,9)],[
 prop('court','building',4.0,3.4,'siheyuan'),prop('tree-yard','tree',9.1,4.2),prop('wood-rail','fence',3.2,7.6),
 npc('chen',7.0,6.3,'Trần Tú','Cư dân Hutong','Đây là đoạn phố hư cấu lấy cảm hứng từ ngõ cổ. Xin giữ yên tĩnh và tôn trọng nhà ở.'),
 item('yard-sign',8.6,5.8,'Biển ngõ','Hình khối cửa và sân lấy cảm hứng từ nhà sân trong, không mô phỏng một tư gia cụ thể.'),
 exit('return-street',3.7,9.5,'Về phố Đông Thành','dongcheng'),exit('dine',9.7,7.4,'Ghé nhà hàng','restaurant'),exit('marketside',10.7,10.0,'Đi chợ địa phương','market')]),
('hotel','Khách sạn sân trong','SẢNH KHÁCH SẠN','hotel','',12,11,(6.4,8.1),[(1,11,2,10)],[
 prop('counter','building',5.4,3.6,'counter'),prop('leaf','tree',9.8,6.1),
 npc('wang',6.6,5.4,'Vương Lệ','Lễ tân','Bạn đang ở sảnh. Ở phase này bạn có thể xem nơi nhận phòng, chưa cần đặt phòng hay thanh toán.','player-dusk'),
 item('front-desk',5.0,6.8,'Quầy lễ tân','Chuẩn bị thông tin đặt phòng và giấy tờ theo từng khách sạn.'),
 exit('leave-lobby',3.7,8.0,'Về phố Đông Thành','dongcheng')]),
('restaurant','Quán ăn đầu ngõ','NHÀ HÀNG · HUTONG','food','',13,11,(6.2,8.2),[(1,12,1,10)],[
 prop('table1','building',4.8,4.9,'dining'),prop('table2','pond',8.7,5.9,'dining'),
 npc('gao',9.4,7.5,'Cao Giai','Nhân viên nhà hàng','Nếu muốn tìm hiểu món ăn, hãy xem thực đơn. Đây là mô phỏng, không bán đồ thật.'),
 item('menu',6.6,6.9,'Thực đơn','Lần tới, bạn sẽ tập gọi món và hỏi về nguyên liệu qua hội thoại.'),
 exit('leave-food',4.2,8.2,'Về ngõ Hutong','hutong')]),
('market','Chợ khu phố','QUẦY HÀNG · PHỐ CŨ','market',sources['hutong'],15,12,(7.4,8.0),[(2,13,3,9)],[
 prop('produce1','building',4.3,4.5,'marketstall'),prop('produce2','pond',10.4,5.4,'marketstall'),
 npc('sun',6.5,5.8,'Tôn Mỹ','Người bán hàng rong','Bạn có thể dạo giữa các quầy. Giá thực tế không được niêm yết trong trò chơi.','player-moss'),
 item('produce-sign',8.5,6.9,'Biển khu rau quả','Quầy rau quả là điểm tham quan và sẽ là nơi tập hỏi giá.'),
 exit('back-hutong',3.8,8.1,'Về ngõ Hutong','hutong')]),
('convenience','Cửa hàng tiện lợi','CỬA HÀNG · ĐÔNG THÀNH','shop','',12,11,(6.3,8.2),[(1,11,2,10)],[
 prop('shelves','building',4.7,4.7,'shelf'),prop('shelves2','pond',8.6,5.6,'shelf'),
 npc('qiao',7.7,6.1,'Kiều Tân','Chủ cửa hàng','Quầy nằm phía lối ra. Ở đây bạn có thể xem cách sắp xếp sản phẩm.','player-dusk'),
 item('labels',5.3,6.9,'Kệ đồ uống','Đọc nhãn để phân biệt nước lọc và đồ uống khác.'),
 exit('back-shop',4.1,8.4,'Về phố Đông Thành','dongcheng')]),
('beihai','Công viên Bắc Hải','HỒ VÀ VƯỜN · BEIHAI','park',sources['beihai'],16,14,(7.1,9.1),[(3,13,7,11),(4,9,4,9)],[
 prop('large-lake','pond',10.0,5.6,'lake'),prop('pagoda','building',6.2,3.5,'pagoda'),prop('park-tree','tree',3.3,6.7),prop('park-tree2','tree',13.2,9.4),
 npc('marta',9.9,8.8,'Marta','Khách du lịch','Mình đến xem cảnh hồ. Bạn có thể tiếp tục ra khu Cố Cung qua lối tham quan.','player-moss'),
 item('lake-info',7.3,6.7,'Bảng cảnh quan','Cảnh trong game gợi ý hồ, cầu và Bạch Tháp; không mô phỏng tuyến đi bộ chính xác.'),
 exit('back-park',4.2,10.2,'Về phố Đông Thành','dongcheng'),exit('go-palace',12,7.8,'Đến khu Cố Cung','palace')]),
('palace','Khu Cố Cung','DI SẢN · PALACE MUSEUM','palace',sources['palace'],16,14,(8.5,9.6),[(2,14,6,12),(5,11,2,7)],[
 prop('palace-gate','building',6.9,4.1,'redgate'),prop('lantern1','lamp',5.4,7.6),prop('lantern2','lamp',9.9,7.6),
 npc('xu',9.6,8.1,'Hứa Lan','Hướng dẫn viên','Khu kiến trúc Tử Cấm Thành gồm nhiều không gian với chức năng khác nhau. Đây chỉ là một điểm nhìn cách điệu.'),
 item('museum-guide',7.2,7.5,'Bảng giới thiệu','Xem trang Palace Museum nếu bạn cần thông tin tham quan thực tế.'),
 exit('back-palace',5.2,10.4,'Về công viên Bắc Hải','beihai')])
]
def props(d):
 return [dict(name=k,type='string',value=v) for k,v in d.items() if v]
def world(row):
 id,title,subtitle,theme,source,w,h,sp,paths,objects=row
 tiles=[2 if any(a<=x<b and c<=y<d for a,b,c,d in paths) else 1 for y in range(h) for x in range(w)]
 objs=[(f'spawn','spawn',*sp,{})]+objects
 return dict(type='map',version='1.10',orientation='isometric',renderorder='right-down',tilewidth=64,tileheight=32,width=w,height=h,infinite=False,properties=props(dict(id=id,title=title,subtitle=subtitle,theme=theme,source=source)),layers=[dict(id=1,type='tilelayer',name='Ground',width=w,height=h,visible=True,opacity=1,x=0,y=0,data=tiles),dict(id=2,type='objectgroup',name='Objects',x=0,y=0,opacity=1,draworder='topdown',objects=[dict(id=i+1,name=n,type=k,x=x*32,y=y*32,width=0,height=0,point=True,rotation=0,visible=True,properties=props(p)) for i,(n,k,x,y,p) in enumerate(objs)])],tilesets=[dict(firstgid=1,source='terrain.tsj')],nextlayerid=3,nextobjectid=len(objs)+1)
out=root/'content/worlds/beijing'
out.mkdir(exist_ok=True,parents=True)
for row in specs:
 d=world(row);d['tilesets'][0]['source']='../terrain.tsj'
 (out/(row[0]+'.json')).write_text(json.dumps(d,ensure_ascii=False)+'\n')
