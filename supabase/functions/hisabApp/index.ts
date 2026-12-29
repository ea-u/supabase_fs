/*/// <reference types="https://deno.land/std@0.203.0/deno.ns.d.ts" />*/
//import { FirestoreAdminClient } from "@koiztech/firestore-admin";
//import { Response } from "asset:///node/undici/fetch.d.ts";
import { google} from "npm:googleapis";
import type { drive_v3 } from "npm:googleapis";
//import { createFirestoreClient, FirestoreClient } from "npm:firebase-rest-firestore";
import { Firestore, FieldValue } from "npm:fires2rest";
//import { DailyActivity } from "./file2.ts"
import * as main2 from "../_shared/main2.ts" 
import { Temporal } from 'npm:@js-temporal/polyfill';


const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
     "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,x-api-key",
    //"Access-Control-Allow-Credentials": "true",
    //"Access-Control-Max-Age": "86400", // cache preflight for 1 day
};

    const clientId = Deno.env.get("g_client_id");      const clientSecret = Deno.env.get("g_client_secret");                      const refreshToken = Deno.env.get("g_refresh_token");
    const SCREENSHOT_FOLDER_ID = Deno.env.get("g_image_folder_id")!;                  
    const DATA_FOLDER_ID = Deno.env.get("g_data_folder_id");
    const CLIENT_EMAIL = Deno.env.get("client_email");
    const PRIVATE_KEY = Deno.env.get("private_key")!.replace(/\\n/g, "\n");
    const PROJECT_ID = Deno.env.get("project_id")

    //if(!CLIENT_EMAIL || !PRIVATE_KEY){ throw Error();}



    
    if (!clientId || !clientSecret || !refreshToken || !SCREENSHOT_FOLDER_ID ||  !DATA_FOLDER_ID || !CLIENT_EMAIL || !PRIVATE_KEY || !PROJECT_ID) {                                                        console.log('error');  
    }//throw new Error("Missing required OAuth credentials in .env file.");     200 }

export async function handler(req: Request): Promise<Response> {

  const url = new URL(req.url); 
  const businessStatusString = "businessesStatus";
  //const usersString = "users"; 
  const usersStatusString = "usersStatus";
  const trialPeriod : number = Number(Deno.env.get("trialPeriod"))??3;//3 ;
  const billingCycle : number = Number(Deno.env.get("billingCycle"))??7;// 7;//days
  
  // In your Deno.serve handler
  if (req.method === "OPTIONS") {
    console.log("inside options");
  return new Response(null, {
    status: 200,
    headers: {...corsHeaders
     },
  });
}
  

  if(req.method =="POST" && url.pathname==='/firstTime'){ try{
    if(req.headers.get('x-api-key')!==Deno.env.get("CLIENT_API_CLIENT")){
      return unauthorized();
    }//('Authentication');
     const body = await req.json() as main2.BusinessStatus//BusinessStatus;/*main2.JWTCustomClaimBlueprint;*/ 
     body.createdAt = Date.now(); 
     const admin =await createFirestoreAdminClient();// new FirestoreAdminClient();
     const docRef = admin.doc(`${businessStatusString}/${body.id}`); 
     const businessStatusWriteResult = await docRef.set(body,{merge:true});
     const userStatus : UsserStatus = {payedAllBillingCycles : false,createdAt : Date.now(),trial : true,status :"Trial", paymentStatusLastCheckedAt : Date.now() };
     const userStatusWriteResult = await admin.doc(`${usersStatusString}/${body.ownerUid}`).set(userStatus,{merge:true}/*new UsserStatus()*/);      
    ///return Response.json({success : true})
     
    //main2.assignCustomToken(uid: body.ownerUid,body); 
     //await main2.setCustomClaimsForFirstTime(body)
     return new Response( JSON.stringify({ message: "Success!" }),{ status: 200,  headers: {...corsHeaders, "Content-Type": "application/json" } }
  );
  }catch(e){
    const error = e instanceof Error ? e: new Error(String(e));
    reportError(error);
  return new Response( JSON.stringify({ error: "Something went wrong"+`::${e}`}),{ status: 501, headers: {...corsHeaders, "Content-Type": "application/json" } }
  );}
  }//if

  
 if(req.method=="POST" && url.pathname==='/onStart'){ 
   const msInDay = 24*60*60*1000;
   var daysUsedOfCurrentBusiness : number = -1; // if trial remains as is else it changes
   var daysRemainingOfCurrentBillingCycle = -1; // if trial remains as is else it changes
   var trial = true; // if trial remains as is else it changes
   //var trialPeriodOfCurrentBusiness : boolean = false;
   try{
    if(req.headers.get('x-api-key')!==Deno.env.get("CLIENT_API_CLIENT")){
      return unauthorized();
    }//('Authentication');
     const arrayOfData = await req.json() as Array<any>;
     const userBody = arrayOfData[0] as User; const currentBusinessId = arrayOfData[1] as string;

     const admin =await createFirestoreAdminClient()// new FirestoreAdminClient();
     for(const id of userBody.listOfBusinessIds){
       const businessStatusDocSnapshot = await admin.doc(`${businessStatusString}/${id}`).get();
       const businessStatusData = businessStatusDocSnapshot.data() as main2.BusinessStatus;
       // check if it is on trialPeroid first
       const timeDiff = Date.now() - businessStatusData.createdAt; 
       const trialPeriodLocal = (timeDiff < trialPeriod* msInDay);
       if (trialPeriodLocal){continue;
         businessStatusData.paymentStatusLastCheckedAt = Date.now(); businessStatusData.status = "Trial" 
         await admin.doc(`${businessStatusString}/${id}`).update({businessStatusData});  //if needed excute it
       } // the ff code will not execute uf true // here adjust data if 

       const billingCycleLocal = billingCycle * msInDay; 
       const paymentTimeDifference = Date.now() - businessStatusData.lastTimePayed;
      
       if(paymentTimeDifference >= billingCycleLocal){
        const dataToSend = {payedAllBillingCycles: false} 
        await admin.doc(`${usersStatusString}/${userBody.uid}`).update({dataToSend,}); 
        return new Response(JSON.stringify({dataToSend}),{ status: 402,  headers: {...corsHeaders, "Content-Type": "application/json"}}    );
        businessStatusData.paymentStatusLastCheckedAt = Date.now(); businessStatusData.status = "Unpaid" 
         await admin.doc(`${businessStatusString}/${id}`).update({businessStatusData}); //if needed excute it
      }

       ///send data to current business.
     if(currentBusinessId === id){
       daysUsedOfCurrentBusiness = paymentTimeDifference/(24*60*60*1000);
       daysRemainingOfCurrentBillingCycle = billingCycle - daysUsedOfCurrentBusiness;
       trial = false;
     }

     }


     //const docRef = admin.doc(`${users}/${body.}`); 
     //await docRef.sea(body); 
     //return Response.json({success : true})
    
     return new Response( JSON.stringify({payedAllBillingCycles : true, trial : trial,
      appVersion : Number(Deno.env.get("appVersion"))??1,forceUpdateForVersion: true,
      daysRemainingOfCurrentBusiness : daysRemainingOfCurrentBillingCycle,daysUsedOfThisCycle : daysUsedOfCurrentBusiness  }),{ status: 200,  headers: {...corsHeaders, "Content-Type": "application/json" } }
  );
  }catch(e){
    const error = e instanceof Error ? e: new Error();
    //addDataToDrive([` ${error.message} \n  ${error.stack} \n ${error.cause} `],`${Deno.env.get("execution_environment")}`, await getDrive());
    reportError(error);
  return new Response( JSON.stringify({ error: "Something went wrong "+error.message + error.stack}),{ status: 500, headers: {...corsHeaders, "Content-Type": "application/json" } }
  );}
  }//if




///updateBusinessInfo
  if(req.method =="POST" && url.pathname==='/updateBusinessInfo'){
    try{
      if(req.headers.get('x-api-key')!==Deno.env.get("ADMIN_API_KEY")){
      return unauthorized();
    }
    const businessStatusBody = await req.json() as main2.BusinessStatus;
    const admin = await createFirestoreAdminClient();
    const writeResult = await admin.doc(`${businessStatusString}/${businessStatusBody.businessId}`).set({"lastTimePayed":Date.now()},{  merge: true }); 
    const dataToSend = {payedAllBillingCycles: false}
      await admin.doc(`${usersStatusString}/${businessStatusBody.ownerUid}`).set(dataToSend,{merge:true});
    return new Response( JSON.stringify({ message: "Success!" }),{ status: 200,  headers: {...corsHeaders, "Content-Type": "application/json" } });

  }catch(e){ 
   const error = e instanceof Error ? e: new Error(); reportError(error);
    return new Response(
    JSON.stringify({ error: "Something went wrong" }),
    { status: 500, headers: {...corsHeaders, "Content-Type": "application/json" } }
  );}
  }// if

  if(req.method =="POST" && url.pathname==='/addPaymentData'){
    return await sendPaymentData(req);
  }
  if(req.method=="PATCH" && url.pathname==='/updateBusinessLists'){
   const response = await addUserToBusiness(req);
   return response;
   
  }
   
    if(req.method=="PATCH" && url.pathname==='/appendLogActivity'){
    const body = await req.json() as Array<string>; 
    const response = await appendToLogOfTheDay(body[0],body[1],body[2]);
   return response;
   
  }

   if(req.method=="POST" && url.pathname==='/getLogActivities'){
     const body = await req.json() as Array<string>;
      const response = await getLogOfTheDay(body[0], body[1],body[2]);
      return response;
              
    }

    if(req.method=="POST" && url.pathname==='updateCustomClaim'){ 
       throw(new Error)
      //const body = await req.json() as Record<string,main2.CustomClaimForABusiness>;
     // main2.setCustomUserClaims ();
    }


  // In your Deno.serve handler

  return new Response("<h1>hi there</h1>", {
    headers: {...corsHeaders, "content-type": "text/html" },
  });

}



if (import.meta.main) {
  Deno.serve(handler);
}
//Deno.serve(() => new Response('Hello, Deno!'))
//
/*interface BusinessStatus extends Record<string,unknown>{
    businessId : string; //= '';
    createdAt : number //= 0;
    lastTimePayed : number//= 0;
    ownerUid : string //= ''
    ownerId : string //= '';
}*/

interface UsserStatus extends Record<string,unknown>{
 payedAllBillingCycles : boolean //= true;
 createdAt : number
 trial : boolean
}

class User{
  uid :string ='';
  id : string = ''; // Uuid().v4();
  name = '';
  listOfBusinessIds : string[] = [];
           
}

async function createFirestoreAdminClient(): Promise<Firestore/*Client*/>{
    //const fbSeviceAccount = JSON.parse(await Deno.readTextFile('.fb_config'));
   /* const firestore = createFirestoreClient({
        projectId:  Deno.env.get("project_id")!,
        privateKey: Deno.env.get("private_key")!.replace(/\\n/g, "\n"),
        clientEmail: Deno.env.get("client_email")!,
    });
   return firestore;*/
   const fsClient = Firestore.useServiceAccount(PROJECT_ID!, {
  clientEmail: CLIENT_EMAIL!,
  privateKey: PRIVATE_KEY!,
   });
   return fsClient;

}

function unauthorized(): Response{
 return new Response(
      JSON.stringify({ error: "Unauthorized: Invalid or missing API key" }),
      { 
        status: 401, 
        headers: { "Content-Type": "application/json" } 
      }
    );
}


async function sendPaymentData(req: Request): Promise<Response> {
  // CORS Headers (Allows frontend requests from any domain)
  
  const clientId = Deno.env.get("g_client_id");
  const clientSecret = Deno.env.get("g_client_secret");
  const refreshToken = Deno.env.get("g_refresh_token");
 const SCREENSHOT_FOLDER_ID = Deno.env.get("g_image_folder_id")!;// "1akObHprrOpqLWXJ914-9xv9-BpBmFnO5";
 const DATA_FOLDER_ID = Deno.env.get("g_data_folder_id")

if (!clientId || !clientSecret || !refreshToken || !SCREENSHOT_FOLDER_ID || !DATA_FOLDER_ID) {
  console.log('error');
  //throw new Error("Missing required OAuth credentials in .env file.");
}

// 1. Setup OAuth2 Client using your personal refresh token
const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
oauth2Client.setCredentials({ refresh_token: refreshToken });
const drive = google.drive({ version: "v3", auth: oauth2Client });

  //if (req.method === "POST") {
    try {
      // Parse multi-part form data from incoming request
      const formData = await req.formData();
      const file = formData.get("file") as File;
      const payload  = formData.get("AdditionalInfo");//?.valueOf() as AdditionalInfo;
      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Convert file blob to a readable Node stream for Google API
      const arrayBuffer = await file.arrayBuffer();
      //const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      //const buffer = new Uint8Array(arrayBuffer);//Uint8Array is iterable, and iterating over it yields numbers (individual bytes). Readable.from(buffer) therefore creates a stream that emits each byte as a separatenumber chunk, which Node.js streams reject.
      const { Readable } = await import("node:stream");
      const mediaStream = Readable.from(buffer);
      

      // Upload file directly to Google Drive
      const driveResponse = await drive.files.create({
        requestBody: {
          name: file.name,
          parents: [SCREENSHOT_FOLDER_ID],
        },
        media: {
          mimeType: file.type || "application/octet-stream",
          body: mediaStream,
        },
        fields: "id, name, webViewLink",
        supportsAllDrives: true, // Required for Shared Drives
      });
    // Extract the properties from driveResponse.data
     const fileId = driveResponse.data.id;
     const viewLink = driveResponse.data.webViewLink;       // Preview link
     const downloadLink = driveResponse.data.webContentLink; // Direct download link
     const directImageUrl = `https://drive.google.com/uc?export=view&id=${fileId}`; // Direct embed link  
    //await appendRowToSheet(Deno.env.get("g_spreadsheetId")!,[payload?.uid,payload?.businessUid,directImageUrl]);
       await addDataToDrive([payload?.valueOf() as string,directImageUrl],directImageUrl+"—"+file.name,drive);
      return new Response(
        JSON.stringify({
          message: "Upload successful!",
          fileId: driveResponse.data.id,
          link: driveResponse.data.webViewLink,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } catch (e) {
      const error = e instanceof Error ? e: new Error();
      reportError(error);
      //console.error("Upload error:", err);
      return new Response(JSON.stringify({ error: "gshdv" /*err.message*/ }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  //}

  //return new Response("Method not allowed", { status: 405 });
 }
//);


async function addDataToDrive(rowData : string[],fileName : string, drive: drive_v3.Drive) : Promise<void> {
    const DATA_FOLDER_ID = Deno.env.get("g_data_folder_id");

     const file = new File(rowData, fileName, { type: "text/plain" });
      const arrayBuffer = await file.arrayBuffer();
            //const arrayBuffer = await file.arrayBuffer();
     const buffer = Buffer.from(arrayBuffer);
                
      const { Readable } = await import("node:stream");
      const mediaStream = Readable.from(buffer);
                  
     const driveResponse = await drive.files.create({
        requestBody: {
          name: file.name,
          parents: [DATA_FOLDER_ID],
        },
        media: {
          mimeType: file.type || "application/octet-stream",
          body: mediaStream,
        },
        fields: "id, name, webViewLink",
        supportsAllDrives: true, // Required for Shared Drives
      });


}


async function getDrive() : Promise<drive_v3.Drive>{
   const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);       oauth2Client.setCredentials({ refresh_token: refreshToken });              return google.drive({ version: "v3", auth: oauth2Client });
}

async function addUserToBusiness (req : Request/*, fsClient : FirestoreClient*/): Promise<Response>{
try{
   /*const CLIENT_EMAIL = Deno.env.get("client_email");
const PRIVATE_KEY = Deno.env.get("private_key_id");

if(!CLIENT_EMAIL || !PRIVATE_KEY){ throw Error();}
  const fsClient = Firestore.useServiceAccount("your-project-id", {
  clientEmail: CLIENT_EMAIL!,
  privateKey: PRIVATE_KEY!,
});
*/
  const fsClient = await createFirestoreAdminClient();
  const payload = await req.json() as Array<string>;
  const businessUid  = payload[0] as string;
  const userId = payload[1] as string;
  const usersCollection = fsClient.collection("users");
  const querySnapshots = await usersCollection
      .where("id", "==", userId).limit(3).get();
  if(querySnapshots.empty){ return getResponseObjectFrom(404,{});}
  else { 
   const id = querySnapshots.docs[0].id;
   const docRef = usersCollection.doc(id); 
   const docRefAfterUpdate =  await docRef.update( {listOfBusinesses : FieldValue.arrayUnion(businessUid)});
  return getResponseObjectFrom( 200, {...corsHeaders,});
  }
 }catch(e){ reportError(e); return getResponseObjectFrom(500, {"message":"may be an annerror has been thrown"});

 }
 

}


async function reportError(e :any){
  const error = e instanceof Error ? e: new Error(e);
  addDataToDrive([` ${error.message} \n  ${error.stack} \n ${error.cause}`],`${Deno.env.get("execution_environment")}`, await getDrive());

}


interface AdditionalInfo{
  businessUid : string;
  uid : string;
 
}

function getResponseObjectFrom(statusCode :number,body : object) : Response{
    return new Response( JSON.stringify(body),
  {status: statusCode,  headers: {...corsHeaders, "Content-Type": "application/json" } }
    );
}


const diectoryOfDailyLogsCollection = `logs/logs/`;

async function appendToLogOfTheDay(businessId : string, userId : string, logMesssage: string,): Promise<Response>{
 /** const nowLocally = new Date(); // ✅ Correct
  const startOfTodayUtc = Date.UTC( nowLocally.getUTCFullYear(), nowLocally.getUTCMonth(),nowLocally.getUTCDate());
 const utcNow = Date.UTC(  nowLocally.getUTCFullYear(),  nowLocally.getUTCMonth(),  nowLocally.getUTCDate(),
  nowLocally.getUTCHours(), nowLocally.getUTCMinutes(), nowLocally.getUTCSeconds(),nowLocally.getUTCMilliseconds()
);
  console.log(startOfTodayUtc);//.toISOString());*/
  
  const startOfDayInUTCTimestamp = Temporal.Now.zonedDateTimeISO('UTC').startOfDay().epochMilliseconds;
  const nowInUTCTimeStamp = Temporal.Now.zonedDateTimeISO('UTC').epochMilliseconds;
  const adminClient = await createFirestoreAdminClient();
  adminClient.doc(`${businessId}/logs/logs/${startOfDayInUTCTimestamp}`).update({
    [nowInUTCTimeStamp] : userId+"\n"+ logMesssage,}
  ); 
  return getResponseObjectFrom(200,{ message: "Success!" });
}


async function getLogOfTheDay(bussinessId : string, userId : string, docId: string) : Promise<Response>{
 const adminClient = await createFirestoreAdminClient();
 const docRef = await adminClient.doc(`${bussinessId}/logs/logs/${docId}`).get(); 
const actualDoc = docRef.data() as Record<string, string> | undefined; //DailyActivity | undefined; 
if(!actualDoc){return getResponseObjectFrom(404,{ message: "Resource Not Found" });}
console.log(actualDoc);
//const sortedMap = new Map( [...actualDoc/*.mapOfActivities*/].sort((a1,b1)=> Number(a1[0]) - Number(b1[0])) ) ;
const sortedMap = new Map( Object.entries(actualDoc).sort((a, b) => Number(a[0]) - Number(b[0]))  );

let logsString : string= "";

for(const [key,value] of sortedMap.entries()){
 /*const date =  new Date(Number(key))
 const time = date.toLocaleDateString("en-GB", {timeZone: "Africa/Addis_Ababa",}).split("T")[0];*/
 try{
 const keyInUTCDates = Temporal.Instant.fromEpochMilliseconds(Number(key));
 const zonedDateTime = keyInUTCDates.toZonedDateTimeISO("Africa/Addis_Ababa");
 const formattedDate  = `${zonedDateTime.hour.toString().padStart(2, '0')} : ${zonedDateTime.minute.toString().padStart(2, '0')}`;

 const activity = `${formattedDate} : \n ${value} \n\n`;
 logsString = logsString + activity; 
 }catch(_e){continue;}
}
return getResponseObjectFrom(200,{logOfActivities : logsString});

}
