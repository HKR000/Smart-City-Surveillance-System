const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const target = `            {/* Notifications Trigger */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white cursor-pointer relative shrink-0 border border-white/5"
              title="System Alert Broadcasts"
            >
              <Bell className="w-4 h-4" />`;

const newHeader = `            {/* Role Toggle Switch */}
            <div className="bg-[#0b0c10] border border-white/10 rounded-lg p-0.5 flex items-center shrink-0 mr-2">
              <button
                onClick={() => setUserRole("citizen")}
                className={\`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer \${
                  userRole === "citizen" ? "bg-emerald-600 text-white" : "text-zinc-500"
                }\`}
              >
                CITIZEN
              </button>
              <button
                onClick={() => setUserRole("admin")}
                className={\`px-2 py-1 rounded text-[9px] font-mono font-extrabold transition-all cursor-pointer \${
                  userRole === "admin" ? "bg-red-600 text-white" : "text-zinc-500"
                }\`}
              >
                ADMIN
              </button>
            </div>

            {/* Notifications Trigger */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-white cursor-pointer relative shrink-0 border border-white/5"
              title="System Alert Broadcasts"
            >
              <Bell className="w-4 h-4" />`;

code = code.replace(target, newHeader);
fs.writeFileSync('src/App.tsx', code);
