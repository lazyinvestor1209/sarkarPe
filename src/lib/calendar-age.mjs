// Arithmetic on civil Gregorian dates; no time-zone/clock conversion of a DOB.
const firstYear=1900,lastYear=2100,msDay=86400000;
const endOfMonth=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const ordinal=({y,m,d})=>Date.UTC(y,m-1,d)/msDay;
export function parseCivilDate(value,label='Date'){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error(label+' must be a complete date.');
 const [y,m,d]=value.split('-').map(Number);
 if(y<firstYear||y>lastYear||m<1||m>12||d<1||d>endOfMonth(y,m))throw new Error(label+' must be a valid date from 1900 to 2100.');
 return {y,m,d};
}
export function localDateString(date=new Date()){
 return [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function addYears(date,n){const y=date.y+n;return {y,m:date.m,d:Math.min(date.d,endOfMonth(y,date.m))}}
function addMonths(date,n){
 const month=date.m-1+n,y=date.y+Math.floor(month/12),m=month%12+1;
 return {y,m,d:Math.min(date.d,endOfMonth(y,m))};
}
export function calendarAge(birthValue,cutoffValue,todayValue=localDateString()){
 const birth=parseCivilDate(birthValue,'Date of birth'),cutoff=parseCivilDate(cutoffValue,'Cutoff date'),today=parseCivilDate(todayValue,'Today');
 if(ordinal(birth)>ordinal(today))throw new Error('Date of birth cannot be in the future.');
 if(ordinal(cutoff)<ordinal(birth))throw new Error('Cutoff date cannot be before the date of birth.');
 let years=cutoff.y-birth.y;
 if(ordinal(addYears(birth,years))>ordinal(cutoff))years--;
 const anniversary=addYears(birth,years);
 let months=0;
 while(months<11&&ordinal(addMonths(anniversary,months+1))<=ordinal(cutoff))months++;
 const days=ordinal(cutoff)-ordinal(addMonths(anniversary,months));
 return {years,months,days,totalDays:ordinal(cutoff)-ordinal(birth)};
}
function parseRange(value,label){
 if(value==='')return null;
 if(typeof value!=='string'||!/^\d{1,3}$/.test(value)||Number(value)>200)throw new Error(label+' must be a whole number from 0 to 200.');
 return Number(value);
}
export function compareCompletedYears(years,minValue='',maxValue=''){
 const min=parseRange(minValue,'Minimum age'),max=parseRange(maxValue,'Maximum age');
 if(min!==null&&max!==null&&min>max)throw new Error('Minimum age cannot exceed maximum age.');
 return min===null&&max===null?null:{within:(min===null||years>=min)&&(max===null||years<=max),min,max};
}
