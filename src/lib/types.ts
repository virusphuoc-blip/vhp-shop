/** Giá trị firestore.rules cho phép ở trường `template` của cửa hàng. */
export type StoredTemplateId = 'xe-may' | 'do-choi' | 'quan-ao' | 'cafe' | 'tap-hoa' | 'do-an' | 'dien-tu' | 'noi-that'
  | 'my-pham' | 'giay-dep' | 'dong-ho' | 'tui-xach' | 'sach' | 'the-thao' | 'me-be' | 'thu-cung' | 'hoa-tuoi' | 'xe-dap' | 'dien-lanh' | 'tiem-banh' | 'trai-cay'

/** Ngành hàng (mỗi ngành có 4–6 mẫu). */
export type CategoryId = StoredTemplateId

export type TemplateId =
  | CategoryId
  | 'xe-may-showroom' | 'xe-may-the-thao' | 'xe-may-co-dien'
  | 'do-choi-pastel' | 'do-choi-vu-tru' | 'do-choi-go'
  | 'quan-ao-street' | 'quan-ao-nu-tinh' | 'quan-ao-tre-trung'
  | 'cafe-dem' | 'cafe-san-vuon' | 'cafe-toi-gian'
  | 'tap-hoa-sieu-thi' | 'tap-hoa-sach' | 'tap-hoa-24h'
  | 'do-an-quan-nhau' | 'do-an-healthy' | 'do-an-com-nha'
  | 'dien-tu-cong-nghe' | 'dien-tu-gia-dung' | 'dien-tu-cao-cap'
  | 'noi-that-bac-au' | 'noi-that-go' | 'noi-that-sang-trong'
  | 'xe-may-dien' | 'xe-may-cu' | 'do-choi-sieu-anh-hung' | 'do-choi-giao-duc'
  | 'quan-ao-cong-so' | 'quan-ao-vintage' | 'cafe-tra-sua' | 'cafe-rang-xay'
  | 'tap-hoa-dac-san' | 'tap-hoa-nhat-han' | 'do-an-an-vat' | 'do-an-lau-nuong'
  | 'dien-tu-gaming' | 'dien-tu-cu' | 'noi-that-van-phong' | 'noi-that-indochine'
  | 'my-pham-han-quoc' | 'my-pham-thien-nhien' | 'my-pham-sang-trong' | 'giay-dep-sneaker'
  | 'giay-dep-cong-so' | 'giay-dep-tre-em' | 'dong-ho-the-thao' | 'dong-ho-bac'
  | 'dong-ho-vang' | 'tui-xach-tre-trung' | 'tui-xach-da-that' | 'tui-xach-du-lich'
  | 'sach-thieu-nhi' | 'sach-van-phong-pham' | 'sach-co' | 'the-thao-gym'
  | 'the-thao-yoga' | 'the-thao-cau-long' | 'me-be-pastel' | 'me-be-nhat-ban'
  | 'me-be-do-go' | 'thu-cung-meo' | 'thu-cung-spa' | 'thu-cung-ca-canh'
  | 'hoa-tuoi-sang-trong' | 'hoa-tuoi-dong-que' | 'hoa-tuoi-su-kien' | 'xe-dap-dua'
  | 'xe-dap-tre-em' | 'xe-dap-co-dien' | 'dien-lanh-sua-chua' | 'dien-lanh-cao-cap'
  | 'dien-lanh-tiet-kiem' | 'tiem-banh-phap' | 'tiem-banh-handmade' | 'tiem-banh-truyen-thong'
  | 'trai-cay-nhap-khau' | 'trai-cay-huu-co' | 'trai-cay-dac-san'

export type OrderStatus = 'new' | 'shipping' | 'done' | 'cancelled'
export type PaymentMethod = 'cod' | 'bank' | 'zalo'
export type DomainStatus = 'none' | 'pending' | 'done'
export type StoreStatus = 'open' | 'closed'

export interface StoreTheme {
  primary: string
  accent: string
  logo: string
  banner: string
  heroTitle: string
  heroSubtitle: string
  /** Mẫu cụ thể trong ngành hàng (lưu trong theme vì `template` chỉ nhận id ngành hàng). */
  variant?: TemplateId
  /** Đuôi subdomain ưu tiên hiển thị & canonical (vd: vhphuoc.io.vn, locninhcity.io.vn, locninhcity.ap.vn). */
  subdomainRoot?: string
}

export interface BankInfo {
  bin: string
  accountNo: string
  accountName: string
}

export interface Store {
  id: string
  ownerUid: string
  ownerEmail: string
  name: string
  slug: string
  template: TemplateId
  phone: string
  zalo: string
  address: string
  description: string
  openHours: string
  shippingFee: number
  freeShipFrom: number
  theme: StoreTheme
  bank: BankInfo
  customDomain: string
  domainStatus: DomainStatus
  active: boolean
  /** Chủ shop / admin tạm đóng cửa hàng (khác `active` – admin khoá hẳn). */
  status: StoreStatus
  closedReason: string
  closedAt?: number
  /** UID người đóng (chủ shop hoặc admin nền tảng). */
  closedBy: string
  /** Link Google Maps hoặc toạ độ "lat,lng" để hiện mã QR vị trí. */
  mapLocation: string
  /** Danh mục do chủ shop quản lý (theo thứ tự hiển thị). Chưa có = dùng danh mục mặc định của mẫu. */
  categories?: string[]
  /** Số sản phẩm hiện có (bộ đếm dùng cho giới hạn gói). Cửa hàng trước v1.1.0 chưa có. */
  productCount?: number
  createdAt?: number
}

export interface Product {
  id: string
  name: string
  price: number
  oldPrice: number
  stock: number
  description: string
  category: string
  /** External image URLs pasted by the owner. */
  images: string[]
  /** Small base64 thumbnail of the first uploaded image (for lists). */
  thumb: string
  /** Number of uploaded (base64) images kept in productMedia/{id}. */
  uploadCount: number
  specs: Record<string, string>
  sizes: string[]
  active: boolean
  createdAt?: number
}

export interface Coupon {
  code: string
  type: 'percent' | 'fixed'
  value: number
  minOrder: number
  expiresAt: string
  active: boolean
  /** 0 = không giới hạn lượt dùng. */
  maxUses: number
  usedCount: number
}

export interface Review {
  id: string
  productId: string
  name: string
  rating: number
  comment: string
  createdAt?: number
}

export interface OrderItem {
  productId: string
  name: string
  price: number
  qty: number
  size: string
  note: string
}

export interface OrderCustomer {
  name: string
  phone: string
  address: string
  note: string
}

export interface Order {
  id: string
  items: OrderItem[]
  customer: OrderCustomer
  mode: string
  booking: string
  payment: PaymentMethod
  subtotal: number
  shipping: number
  discount: number
  couponCode: string
  total: number
  status: OrderStatus
  stockApplied: boolean
  createdAt?: number
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'Mới',
  shipping: 'Đang giao',
  done: 'Hoàn thành',
  cancelled: 'Đã huỷ',
}

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  bank: 'Chuyển khoản / VietQR',
  zalo: 'Đặt qua Zalo',
}

export type Plan = 'free' | 'vip'

export interface UserAccount {
  uid: string
  email: string
  plan: Plan
  vipExpiresAt?: number
  createdAt?: number
}

export interface PlanLimits {
  /** 1 = khoá mẫu đã chọn khi tạo cửa hàng; >= 2 = được đổi mẫu. */
  maxTemplates: number
  /** 0 = không giới hạn. */
  maxProducts: number
}

export interface PlansConfig {
  free: PlanLimits
  vip: PlanLimits
}

export interface PlatformSettings {
  freeMode: boolean
  freeClosedAt?: number
}

/** Mốc thời hạn VIP bán qua chuyển khoản. */
export type VipTerm = 'm1' | 'm3' | 'm6' | 'm12'

export interface PaymentConfig {
  bank: BankInfo
  /** Giá (đồng) từng mốc; thiếu hoặc 0 = chưa mở bán. */
  prices: Partial<Record<VipTerm, number>>
}

export type VipOrderStatus = 'pending' | 'submitted' | 'approved' | 'rejected' | 'cancelled'

export interface VipOrder {
  /** Cũng là nội dung chuyển khoản. */
  id: string
  uid: string
  email: string
  term: VipTerm
  months: number
  amount: number
  /** Tài khoản nhận tiền tại thời điểm tạo đơn. */
  bank: BankInfo
  status: VipOrderStatus
  /** Link ảnh hoặc ảnh base64 nhỏ khách gửi làm bằng chứng. */
  proof: string
  createdAt?: number
  submittedAt?: number
  decidedAt?: number
  vipExpiresAt?: number
  rejectReason?: string
}
