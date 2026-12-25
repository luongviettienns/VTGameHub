// A closed promenade. Coordinates are measured in squares, with +Z towards the viewer.
const PhoViet = (() => {
  const step=1.55
  const corners=[
    [-8,2],[-6,2],[-6,5],[-2,5],[-2,2],[0,2],[0,5],[4,5],[4,2],[8,2],
    [8,-2],[3,-2],[3,-5],[-1,-5],[-1,-2],[-3,-2],[-3,-5],[-7,-5],[-7,-2],[-8,-2],
  ]
  const route=[]
  corners.forEach(([x,z],i)=>{
    const [u,v]=corners[(i+1)%corners.length]
    if(x!==u && z!==v) throw Error('Diagonal street')
    while(x!==u || z!==v) {
      route.push([x*step,z*step])
      x+=Math.sign(u-x)
      z+=Math.sign(v-z)
    }
  })
  const districts = [
    ['Xứ Thanh',0x80bc32], ['Đồng quê',0xe2a225], ['Phố cà phê',0xf76c39], ['Đại lộ',0x308deb],
    ['Phố mới',0xab66d6], ['Hồ Gươm',0x0ab9b2], ['Ba Đình',0xf45460], ['Phố cổ',0xe25c9b],
  ]
  const stops = [
    ['Xuất phát','arrow','Heo đất lên đường, đi một vòng phố Việt!'],
    ['Bến xe','bus','Lên xe về Thanh Hóa nào!'],
    ['Cầu Hàm Rồng','bridge','Qua sông Mã, về xứ Thanh.'],
    ['Bánh răng bừa','bread','Bóc lá chuối, thơm mùi hành phi.'],
    ['Vườn rau má','tree','Lá xanh tròn xoe như đồng xu.'],
    ['Chợ Vườn Hoa','shop','Ghé chợ mua quà cho cả nhà.'],
    ['Nem chua','gift','Bóc mấy lớp lá mới thấy nem!'],
    ['Rau má Thanh Hóa','leaf','Một ly rau má, mát cả phố.'],

    ['Bánh mì','bread','Ổ giòn, thêm chả, nhớ bỏ ớt!'],
    ['Sầm Sơn','ice','Ăn kem trên bãi biển đầy nắng.'],
    ['Vườn tre','tree','Nghe lá tre xào xạc trong gió.'],
    ['Túi lì xì','mail','Một lời chúc may mắn đầu năm.'],
    ['Đường làng','bridge','Qua cầu nhỏ, về sân đình.'],
    ['Chiếu Hoa','star','Dừng chân mở sới lắc bát cả bàn!'],
    ['Quà quê','gift','Túi quà to hơn cả ba lô!'],
    ['Chuyến tàu Bắc','train','Tàu lăn bánh ra thủ đô.'],

    ['Ga Hà Nội','train','Sắp đến phố cà phê rồi.'],
    ['Tiệm tạp hóa','shop','Đổi chai lấy kẹo tuổi thơ.'],
    ['Bánh gối','bread','Vỏ giòn rụm, nhân nóng hổi.'],
    ['Cà phê đường tàu','cup','Cốc nâu đá bên đường ray.'],
    ['Trà chanh','drink','Một cốc trà, tám chuyện cả tối.'],
    ['Quà bất ngờ','gift','Quà nhỏ, hồi hộp to!'],
    ['Hiệu sách','book','Mở trang sách, gặp chuyện hay.'],
    ['Phố ăn đêm','shop','Đi một vòng, no cả bụng.'],

    ['Điểm đón xe','bus','Đón xe buýt đi dạo phố.'],
    ['Rạp chiếu phim','star','Bắp rang thơm cả góc phố.'],
    ['Chiếu Hoa · Đại lộ','star','Dừng chân mở sới lắc bát cả bàn!'],
    ['Siêu thị','shop','Mua một túi, xách về ba túi.'],
    ['Khu cao ốc','city','Đố bạn đếm hết các ô cửa!'],
    ['Cà phê trứng','cup','Lớp kem bông như mây.'],
    ['Đường Trần Duy Hưng','streetPlate','Đại lộ rực sáng giữa lòng Hà Nội.'],
    ['Hòm thư','mail','Gửi một tấm thiệp về nhà.'],

    ['Sân bay Nội Bài','plane','Bay qua phố, ngắm mái nhà.'],
    ['Cầu Nhật Tân','bridge','Năm nhịp cầu nối đôi bờ.'],
    ['Vườn đào','tree','Tết về, cành đào nở rộ.'],
    ['Công viên nước','drink','Trượt một vòng, ướt từ đầu tới chân.'],
    ['Vé may mắn','star','Cào nhẹ xem trúng gì nào!'],
    ['Hồ Tây','ice','Vừa đạp vịt vừa ăn kem.'],
    ['Đường Thanh Niên','tree','Hai bên đường là hai mặt hồ.'],
    ['Chiếu Hoa · Hồ Gươm','star','Dừng chân mở sới lắc bát cả bàn!'],

    ['Kem Tràng Tiền','ice','Ăn nhanh kẻo kem chảy mất.'],
    ['Cầu Thê Húc','bridge','Cầu đỏ cong mình trong nắng sớm.'],
    ['Tháp Rùa','tower','Một góc Hồ Gươm giữa lòng phố.'],
    ['Phố đi bộ','star','Nhảy dây hay chơi ô ăn quan?'],
    ['Bưu điện Bờ Hồ','mail','Gửi lời chào từ Hà Nội.'],
    ['Phố sách','book','Đọc hết truyện vẫn chưa muốn về.'],
    ['Bánh cốm','gift','Gói cả hương thu trong lá xanh.'],
    ['Trà sen','cup','Hương sen thơm bên hồ.'],

    ['Chốt CSGT','police','Thổi nồng độ! Dừng đây là vào Hỏa Lò.'],
    ['Sách lịch sử','book','Lật mở những trang sử xưa.'],
    ['Vườn bách thảo','tree','Nghỉ chân dưới tán cây xanh.'],
    ['Bảo tàng','monument','Chuyến tham quan đầy bất ngờ.'],
    ['Đường Hùng Vương','tree','Hàng cây rợp bóng mát.'],
    ['Chiếu Hoa · Ba Đình','star','Dừng chân mở sới lắc bát cả bàn!'],
    ['Lăng Bác','monument','Ghé Ba Đình trong nắng sớm.'],
    ['Chùa Một Cột','tower','Đóa sen giữa mặt nước.'],

    ['Ô Quan Chưởng','tower','Cửa ô xưa đón khách ghé thăm.'],
    ['Hàng Mã','gift','Lồng đèn sáng cả con phố.'],
    ['Hàng Bạc','coin','Bạc sáng lấp lánh trong tủ kính.'],
    ['Chợ Đồng Xuân','shop','Sắm đủ quà cho cả nhà.'],
    ['Cầu Long Biên','bridge','Ngắm sông Hồng từ trên cầu.'],
    ['Hàng Buồm','drink','Dừng chân uống cốc mía đá.'],
    ['Bánh mì phố cổ','bread','Thêm một ổ mang về nhé!'],
    ['Ống heo','coin','Cất đồng xu cuối trước khi về.'],
  ].map(([name,icon,caption],i)=>{
    const [district,color] = districts[Math.floor(i/8)]
    return {name,icon,caption,district,color,pos:route[i]}
  })
  if(stops.length!==route.length) throw Error('Missing board squares')
  const landmarks=[
    {stop:7,x:-6.2,z:4.65,top:1.84},
    {stop:19,x:3.1,z:4.65,top:1.95},
    {stop:30,x:9.28,z:.05,top:2.4},
    {stop:42,x:1.55,z:-4.65,top:1.96},
    {stop:54,x:-7.75,z:-4.65,top:2.1},
    {stop:62,x:-10.427,z:1.592,top:1.811},
  ].map(p=>({...p,name:stops[p.stop].name}))
  return {stops,landmarks,corners,step}
})()
if (typeof module !== 'undefined') module.exports = PhoViet
