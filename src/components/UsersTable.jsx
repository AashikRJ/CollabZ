// // src/components/UsersTable.jsx
// import React from "react";
// import ErrorBanner from "./ErrorBanner";
// import UserRow from "./UserRow";

// export default function UsersTable({
//   users,
//   loading,
//   err,
//   userPage,
//   setUserPage,
//   userTotal,
//   userPageSize,
//   setUserPageSize,
//   searchInput,
//   setSearchInput,
//   setUserSearch,
//   userRole,
//   setUserRole,
//   userIsActive,
//   setUserIsActive,
//   loadUsers,
//   changeRole,
// }) {
//   if (err) return <ErrorBanner text={err} />;

//   return (
//     <div className="bg-white rounded-2xl border p-4">
//       {/* Header with filters */}
//       <div className="mb-3 flex flex-wrap items-center gap-2">
//         <h2 className="text-lg font-semibold text-slate-800 mr-auto">
//           Manage Users
//         </h2>
//         {loading && <span className="text-xs text-slate-500">Loading…</span>}

//         {/* Search box + button */}
//         <form
//           onSubmit={(e) => {
//             e.preventDefault();
//             setUserPage(1);
//             setUserSearch(searchInput);
//           }}
//           className="flex gap-2"
//         >
//           <input
//             value={searchInput}
//             onChange={(e) => setSearchInput(e.target.value)}
//             placeholder="Search name/email"
//             className="px-2 py-1 rounded border border-slate-300 text-sm"
//           />
//           <button
//             type="submit"
//             className="px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm"
//           >
//             Search
//           </button>
//         </form>

//         {/* Role filter */}
//         <select
//           value={userRole}
//           onChange={(e) => {
//             setUserPage(1);
//             setUserRole(e.target.value);
//           }}
//           className="px-2 py-1 rounded border border-slate-300 text-sm"
//           title="Role"
//         >
//           <option value="">All roles</option>
//           <option value="User">User</option>
//           <option value="Manager">Manager</option>
//         </select>

//         {/* Active filter */}
//         <select
//           value={userIsActive}
//           onChange={(e) => {
//             setUserPage(1);
//             setUserIsActive(e.target.value);
//           }}
//           className="px-2 py-1 rounded border border-slate-300 text-sm"
//           title="Active"
//         >
//           <option value="">All</option>
//           <option value="true">Active</option>
//           <option value="false">Inactive</option>
//         </select>

//         {/* Page size */}
//         <select
//           value={userPageSize}
//           onChange={(e) => {
//             setUserPage(1);
//             setUserPageSize(Number(e.target.value));
//           }}
//           className="px-2 py-1 rounded border border-slate-300 text-sm"
//           title="Page size"
//         >
//           <option value={10}>10</option>
//           <option value={20}>20</option>
//           <option value={50}>50</option>
//           <option value={100}>100</option>
//         </select>

//         {/* Manual refresh */}
//         <button
//           onClick={loadUsers}
//           type="button"
//           className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm"
//         >
//           Refresh
//         </button>
//       </div>

//       {/* Table */}
//       <div className="overflow-x-auto">
//         <table className="min-w-full text-sm">
//           <thead>
//             <tr className="text-left text-slate-500">
//               <th className="px-3 py-2">Name</th>
//               <th className="px-3 py-2">Email</th>
//               <th className="px-3 py-2">Role</th>
//               <th className="px-3 py-2">Reason (optional)</th>
//               <th className="px-3 py-2">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {users.length === 0 ? (
//               <tr>
//                 <td
//                   colSpan={5}
//                   className="px-3 py-8 text-center text-slate-500"
//                 >
//                   {loading ? "Loading…" : "No users found."}
//                 </td>
//               </tr>
//             ) : (
//               users.map((u) => (
//                 <UserRow key={u.id} u={u} onChangeRole={changeRole} />
//               ))
//             )}
//           </tbody>
//         </table>
//       </div>

//       {/* Pagination */}
//       <div className="flex items-center justify-between px-1 py-2">
//         <button
//           onClick={() => setUserPage((p) => Math.max(1, p - 1))}
//           disabled={userPage <= 1}
//           className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-sm"
//         >
//           Prev
//         </button>

//         <div className="text-sm text-slate-600">
//           Page <span className="font-medium">{userPage}</span>
//           {userTotal ? (
//             <>
//               {" "}
//               | Total: <span className="font-medium">{userTotal}</span>
//             </>
//           ) : null}
//         </div>

//         <button
//           onClick={() => setUserPage((p) => p + 1)}
//           className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm"
//         >
//           Next
//         </button>
//       </div>
//     </div>
//   );
// }


// src/components/UsersTable.jsx
import React, { useState } from "react";

function ErrorBanner({ text }) {
  if (!text) return null;
  return (
    <div className="mb-3 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded">
      {text}
    </div>
  );
}

function UserRow({ u, onChangeRole }) {
  const [reason, setReason] = useState("");
  const isManager = (u.roles || []).includes("Manager");
  const targetUp = isManager ? null : "Manager";
  const targetDown = isManager ? "User" : null;

  return (
    <tr className="border-t">
      <td className="px-3 py-2 font-medium text-slate-800">{u.displayName}</td>
      <td className="px-3 py-2 text-slate-600">{u.email}</td>
      <td className="px-3 py-2">
        <span
          className={`inline-block text-xs px-2 py-0.5 rounded ${
            isManager ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
          }`}
        >
          {isManager ? "Manager" : "User"}
        </span>
      </td>
      <td className="px-3 py-2">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason (optional)"
          className="w-full max-w-xs rounded border border-slate-300 px-2 py-1"
        />
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          {targetUp && (
            <button
              onClick={() => onChangeRole(u.id, targetUp, reason)}
              className="text-xs px-3 py-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Promote to Manager
            </button>
          )}
          {targetDown && (
            <button
              onClick={() => onChangeRole(u.id, targetDown, reason)}
              className="text-xs px-3 py-1.5 rounded bg-slate-200 text-slate-800 hover:bg-slate-300"
            >
              Demote to User
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function UsersTable({
  users = [],
  loading,
  err,
  userPage,
  setUserPage,
  userTotal,
  userPageSize,
  setUserPageSize,
  searchInput,
  setSearchInput,
  setUserSearch,
  userRole,
  setUserRole,
  userIsActive,
  setUserIsActive,
  loadUsers,
  changeRole,
}) {
  if (err) return <ErrorBanner text={err} />;

  return (
    <div className="bg-white rounded-2xl border p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold text-slate-800 mr-auto">Manage Users</h2>
        {loading && <span className="text-xs text-slate-500">Loading…</span>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setUserPage(1);
            setUserSearch(searchInput);
          }}
          className="flex gap-2"
        >
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name/email"
            className="px-2 py-1 rounded border border-slate-300 text-sm"
          />
          <button
            type="submit"
           className="px-3 py-1.5 rounded bg-black text-white hover:bg-white hover:text-black text-sm transition-colors duration-300 ease-in-out border border-black"
            >
            Search
            </button>
        </form>

        <select value={userRole} onChange={(e) => { setUserPage(1); setUserRole(e.target.value); }} className="px-2 py-1 rounded border border-slate-300 text-sm" title="Role">
          <option value="">All roles</option>
          <option value="User">User</option>
          <option value="Manager">Manager</option>
        </select>

        {/* <select value={userIsActive} onChange={(e) => { setUserPage(1); setUserIsActive(e.target.value); }} className="px-2 py-1 rounded border border-slate-300 text-sm" title="Active">
          <option value="">All</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <select value={userPageSize} onChange={(e) => { setUserPage(1); setUserPageSize(Number(e.target.value)); }} className="px-2 py-1 rounded border border-slate-300 text-sm" title="Page size">
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
        </select> */}

        <button onClick={loadUsers} type="button" className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm">
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Reason (optional)</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                  {loading ? "Loading…" : "No users found."}
                </td>
              </tr>
            ) : (
              users.map((u) => <UserRow key={u.id} u={u} onChangeRole={changeRole} />)
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-1 py-2">
        <button onClick={() => setUserPage((p) => Math.max(1, p - 1))} disabled={userPage <= 1} className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-sm">
          Prev
        </button>
        <div className="text-sm text-slate-600">
          Page <span className="font-medium">{userPage}</span>
          {/* {userTotal ? <> | Total: <span className="font-medium">{userTotal}</span></> : null} */}
        </div>
        <button onClick={() => setUserPage((p) => p + 1)} className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-sm">
          Next
        </button>
      </div>
    </div>
  );
}