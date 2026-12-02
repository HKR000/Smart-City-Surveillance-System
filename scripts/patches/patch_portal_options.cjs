const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

const oldIssue = `<select 
                            value={issueType} 
                            onChange={(e) => setIssueType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none focus:border-blue-500/40"
                          >
                            <option value="Traffic Accident">Traffic Accident / Collision</option>
                            <option value="Fire">Fire / Smoke Hazard</option>
                            <option value="Crowd Surge">Crowd Surge / Stampede Risk</option>
                            <option value="Weather Hazard">Weather / Underpass Flooding</option>
                            <option value="Medical Emergency">Trauma / Medical Support</option>
                          </select>`;

const newIssue = `<select 
                            value={issueType} 
                            onChange={(e) => setIssueType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white focus:outline-none focus:border-blue-500/40"
                          >
                            <optgroup label="Noida Authority (Civic)" className="bg-[#12131a]">
                              <option value="Road Damage">Potholes / Road Damage (Sector Roads)</option>
                              <option value="Streetlight">Streetlight Malfunction</option>
                              <option value="Sanitation">Garbage Dump / Sanitation (Swachh Noida)</option>
                              <option value="Encroachment">Public Land Encroachment</option>
                            </optgroup>
                            <optgroup label="Emergency & Police (112 / 108)" className="bg-[#12131a]">
                              <option value="Traffic Accident">Traffic Accident / NH-24 Collision</option>
                              <option value="Fire">Fire / Smoke Hazard</option>
                              <option value="Medical Emergency">Trauma / Medical Support</option>
                              <option value="Law & Order">Law & Order Disturbance</option>
                            </optgroup>
                          </select>`;

code = code.replace(oldIssue, newIssue);

const oldBills = `<select 
                            value={billType} 
                            onChange={(e) => setBillType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Electricity">UPPCL Electricity Grid</option>
                            <option value="Water Supply">Municipal Water Sewage Flow</option>
                            <option value="Gas Grid">PNG Pipeline Supply</option>
                          </select>`;

const newBills = `<select 
                            value={billType} 
                            onChange={(e) => setBillType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="PVVNL">PVVNL - Pashchimanchal Vidyut Vitran (Electricity)</option>
                            <option value="Jal Board">Noida Jal Board (Water & Sewage)</option>
                            <option value="IGL">IGL - Indraprastha Gas Limited (PNG)</option>
                            <option value="Property Tax">Noida Authority Property Tax</option>
                          </select>`;
code = code.replace(oldBills, newBills);

const oldAppt = `<select 
                            value={apptDept} 
                            onChange={(e) => setApptDept(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Urban Planning">Urban Planning & Spatial Twin Division</option>
                            <option value="Police Dispatch">Noida Sec-62 Police HQ</option>
                            <option value="Registry">Land & Revenue Certification</option>
                          </select>`;

const newAppt = `<select 
                            value={apptDept} 
                            onChange={(e) => setApptDept(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Authority">Noida Authority, Sec-6 (Urban Planning)</option>
                            <option value="Police">Police Commissionerate, Sec-108</option>
                            <option value="Sub-Registrar">Sub-Registrar Office, Sec-33 (Property)</option>
                            <option value="ARTO">ARTO Office, Sec-32 (Driving License/Vehicle)</option>
                          </select>`;
code = code.replace(oldAppt, newAppt);

const oldSchemes = `<select 
                            value={schemeSelected} 
                            onChange={(e) => setSchemeSelected(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Solar Rooftop Subsidy">Pradhan Mantri Solar Rooftop Grid (40% Grant)</option>
                            <option value="Rainwater Grid Mandate">Water Harvesting Infrastructure Bonus</option>
                            <option value="Digital Noida Literacy">Youth Tech Skill & Coding Fellowship</option>
                          </select>`;

const newSchemes = `<select 
                            value={schemeSelected} 
                            onChange={(e) => setSchemeSelected(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="PM Surya Ghar">PM Surya Ghar Muft Bijli Yojana</option>
                            <option value="Abhyudaya">UP Mukhyamantri Abhyudaya Yojana (Free Coaching)</option>
                            <option value="PMJAY">Ayushman Bharat - PMJAY (Health Coverage)</option>
                            <option value="Noida EV Subsidy">UP EV Manufacturing & Mobility Policy Subsidy</option>
                          </select>`;
code = code.replace(oldSchemes, newSchemes);

const oldCert = `<select 
                            value={certType} 
                            onChange={(e) => setCertType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Birth Certificate">Birth Registration Certificate</option>
                            <option value="Marriage File">Marriage License Document</option>
                            <option value="Commercial License">Zoning Compliant Trade Permit</option>
                          </select>`;

const newCert = `<select 
                            value={certType} 
                            onChange={(e) => setCertType(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white"
                          >
                            <option value="Birth/Death">Birth / Death Certificate (UP eNagarSewa)</option>
                            <option value="eDistrict">Income / Caste / Domicile (e-District UP)</option>
                            <option value="Marriage">Marriage Registration (IGRS UP)</option>
                            <option value="Trade License">Trade License (Noida Authority)</option>
                          </select>`;
code = code.replace(oldCert, newCert);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
