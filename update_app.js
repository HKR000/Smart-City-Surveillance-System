const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(
  'import {',
  'import { Home, LayoutDashboard, Map as MapIcon, Layers, Activity as ActivityIcon, Users, Bot as BotIcon, Smartphone, Settings, Phone, User as UserIcon, '
);

// We'll use multi_edit_file for specific sections instead of this messy JS script
