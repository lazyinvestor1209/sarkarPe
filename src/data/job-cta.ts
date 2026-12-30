// These CTAs navigate to editorial details, never claim an official application is open.
// No direct application URL has passed the issuer permission and live-window checks yet.
export function jobDetailLabel(state:string,hi=false){
 const labels:Record<string,[string,string]>={
  'Past stated window':['View archived details','पुरानी भर्ती की जानकारी'],
  'Upcoming window':['View application dates','आवेदन की तारीखें देखें'],
  'Within stated dates — verify time':['Check application status','आवेदन की स्थिति जाँचें'],
  'Deadline stated — verify opening':['Check application status','आवेदन की स्थिति जाँचें'],
  'Dates not verified':['Check application status','आवेदन की स्थिति जाँचें'],
  'Recheck source':['Check application status','आवेदन की स्थिति जाँचें'],
  'Verify source':['Check application status','आवेदन की स्थिति जाँचें'],
  'Release announced':['View recruitment details','भर्ती की जानकारी देखें'],
 };
 return (labels[state]||labels['Verify source'])[hi?1:0];
}
