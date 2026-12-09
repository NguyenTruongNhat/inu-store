export const initialRoles = [
  {
    id: 1,
    name: "Admin",
    description: "Manage user accounts and system settings.",
    system: true,
    permissionIds: [1, 2, 3, 4],
  },
  {
    id: 2,
    name: "Manager",
    description: "Manage users and store operations.",
    system: true,
    permissionIds: [1, 3],
  },
  {
    id: 3,
    name: "Member",
    description: "Default role for members.",
    system: true,
    permissionIds: [3],
  },
  {
    id: 4,
    name: "Support",
    description: "Look up account information for support.",
    permissionIds: [1],
  },
  {
    id: 5,
    name: "Auditor",
    description: "Sample role with no user assignments.",
    permissionIds: [],
  },
];

export const initialPermissions = [
  {
    id: 1,
    name: "User::GetAllUsers",
    description: "View the user list.",
  },
  {
    id: 2,
    name: "User::CreateUser",
    description: "Create user accounts.",
  },
  { id: 3, name: "File::Read", description: "View and download demo files." },
  { id: 4, name: "File::Upload", description: "Upload files to demo storage." },
  { id: 5, name: "Report::Read", description: "View sample reports." },
];

const names = [
  "mai.nguyen",
  "linh.tran",
  "minh.le",
  "thao.pham",
  "khanh.vo",
  "an.dang",
  "huy.do",
  "yen.hoang",
  "bao.bui",
  "ngoc.vu",
  "duy.phan",
  "hanh.ho",
  "tuan.ngo",
  "chi.ly",
  "quan.trinh",
  "lan.duong",
  "nam.dinh",
  "vy.truong",
  "hieu.lam",
  "trang.mai",
  "phuc.cao",
  "nhu.luu",
  "son.ha",
];

export const initialUsers = names.map((name, index) => ({
  id: 101 + index,
  name,
  email: name + "@example.com",
  roleIds: index === 0 ? [1, 4] : [index % 5 === 0 ? 2 : 3],
}));

export const initialParameters = {
  "Store.DisplayName": "INuStore",
  "Store.WelcomeMessage": "Welcome to INuStore!\nSupport hours: 08:00–17:00.",
  "Store.FooterNote": "",
};

export const demoFileId = "f14e17cc-1787-4a66-88a2-31cff4067511";
export const waitForPreview = () =>
  new Promise((resolve) => setTimeout(resolve, 420));

export function requestPreview(method, route, status, value) {
  return {
    method,
    route,
    status,
    response:
      status >= 400
        ? { isSuccess: false, error: { message: value } }
        : status === 204
          ? null
          : { isSuccess: true, value },
  };
}
