import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// I need to add </div> before the final </div> that closes the outer most container.
const oldFooter = `      </footer>\n\n    </div>\n  );\n}`;
const newFooter = `      </footer>\n    </div>\n    </div>\n  );\n}`;

content = content.replace(oldFooter, newFooter);
fs.writeFileSync('src/App.tsx', content);
