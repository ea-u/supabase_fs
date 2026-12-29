import * as j from "jsr:@panva/jose";

const PROJECT_ID = Deno.env.get("project_id");
const SERVICE_ACCOUNT_EMAIL = Deno.env.get('client_email');
const PRIVATE_KEY_PEM = Deno.env.get('private_key')!.replace(/\\n/g, "\n");

// Firebase's Identity Toolkit audience — this is a constant, not a secret,
// so it stays hardcoded rather than being pulled from the environment.
//const FIREBASE_AUDIENCE = 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit';

if (!SERVICE_ACCOUNT_EMAIL || !PRIVATE_KEY_PEM /*i|| !FIREBASE_AUDIENCE*/  || !PROJECT_ID)
  {console.log("inside "); /*throw new Error();*/}

const appVersionForToken = 1;

interface CachedToken {
  token: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

/**
 * Exchange a self-signed JWT for a Google OAuth2 access token.
 * Results are cached until ~60s before expiry.
 */
async function getAccessToken(/*sa: ServiceAccount*/): Promise<string> {
  const now = Math.floor(Date.now() / 1000);

  if (cachedToken && cachedToken.expiresAt > now + 60) {
    return cachedToken.token;
  }

  const privateKey = await j.importPKCS8(PRIVATE_KEY_PEM!, "RS256");

  const assertion = await new j.SignJWT({
    scope: "https://www.googleapis.com/auth/identitytoolkit",
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(SERVICE_ACCOUNT_EMAIL!)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(privateKey);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    throw new Error(
      `OAuth token exchange failed (${res.status}): ${await res.text()}`,
    );
  }

  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: now + data.expires_in,
  };
  console.log("getAccessToken\n:"+JSON.stringify( data));
  return data.access_token;
}
/**
 * Set (or clear) custom claims on a Firebase Auth user.
 * Pass `null` as claims to remove all custom claims.
 */
export async function setCustomUserClaims(
  //  sa: ServiceAccount,
  //uid: string,
  claims?: JWTCustomClaimBlueprint/*Record<string, unknown> | null*/,
): Promise<void> {
  const accessToken = await getAccessToken();

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:update`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        //localId: uid,
        customAttributes:claims === null ? null : JSON.stringify(claims),
      }),
    },
  );

  if (!res.ok) {
    throw new Error(
      `Failed to set custom claims (${res.status}): ${await res.text()}`,
    );
  }
  console.log("getUserInfo\n:"+JSON.stringify( res.json()));
}

export async function getCustomUserClaims(
  uid: string,
): Promise<JWTCustomClaimBlueprint> /*Promise<Record<string, unknown>>*/ {
  const accessToken = await getAccessToken();

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:lookup`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        localId: [uid],
      }),
    },
  );

  if (!res.ok) {
    throw new Error(
      `Failed to get Firebase user (${res.status}): ${await res.text()}`,
    );
  }

  const data = (await res.json()) as LookupResponse;
  console.log("getUserInfo\n:"+JSON.stringify( data));

  const user = data.users?.[0];

  if (!user) {
    throw new Error(`Firebase user '${uid}' was not found`);
  }

  // Firebase returns customAttributes as a JSON string.
  if (!user.customAttributes) {
    return {cob:{},appVersion :appVersionForToken,currentBussiness : "",};
  }

  try {
    return JSON.parse(user.customAttributes);
  } catch {
    throw new Error(
      `Firebase returned invalid customAttributes for user '${uid}'`,
    );
  }
}


export async function verifyFirebaseIdToken(idToken: string,){
  const JWKS = j.createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);
  const { payload } = await j.jwtVerify( idToken, JWKS,
    {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
    },
  );

  if (!payload.sub) {
    throw new Error("Missing Firebase UID");
  }

  return payload;
}

console.log("––··••··––")
export async function assignCustomToken(uid: string, customClaimTiBeAddedOrUpdated : BusinessStatus) : Promise<void>{
const customClaims = await getCustomUserClaims(uid) as JWTCustomClaimBlueprint//Record<string,Partial<CustomClaimForABusiness>>;
const claimsOfBusinesses = customClaims.cob

claimsOfBusinesses[customClaimTiBeAddedOrUpdated.id] = customClaimTiBeAddedOrUpdated
setCustomUserClaims(//uid,
  customClaims)
/*const claimForBusinesses : Record<string,Partial<CustomClaimForABusiness>>= {businessuid : {id: "1"} }
const b2 = claimForBusinesses["b2"]??{}
console.log(b2)

b2.id = "hhhh";
b2.r="yehgdg"
b2.p = ["husyd","ywuhwy"]

claimForBusinesses["b2"] = b2
console.log(claimForBusinesses["b2"])
console.log(claimForBusinesses)
claimForBusinesses["b2"] = {id: "3rd one"}
console.log("3rs assignation :\n"+claimForBusinesses["b2"])
console.log(claimForBusinesses)

//setCustomUserClaims("k0D9uKTjmJQ1X0vBOhg8ANK5yLT2",claimForBusinesses)
async function main() : Promise<void>{
console.log( await getAccessToken())
}*/
}
//setCustomUserClaims("k0D9uKTjmJQ1X0vBOhg8ANK5yLT2",{cob:{"gdygsg":{id:"gdygsg",r:"c",p:[]}}})
//asaignCustomToken("k0D9uKTjmJQ1X0vBOhg8ANK5yLT2",{id:"uiushu",r:"c",p:[]});
//verifyFirebaseIdToken(getCustomUserClaims().);
 export interface BusinessStatus extends Record<string,unknown>{
 id: string
 r: string
 p:string[]
 w:string[]

  createdAt : number//= 0;
  lastTimePayed : number
  ownerUid :string;
  ownerId : string;
  status : BusinessPaymentStatus
  paymentStatusLastCheckedAt : number

}

type BusinessPaymentStatus = "Paid"|"Unpaid"|"Trial"
type LookupResponse = {
  users?: FirebaseUserInfo[];
};

export interface JWTCustomClaimBlueprint{
 cob:Record<string,BusinessStatus>//claumsOfBusinesses
  currentBussiness : string//CustomClaimForABusiness[];
  appVersion : number
}

type FirebaseUserInfo = {
  localId?: string;
  customAttributes?: string;
};


export function setCustomClaimsForFirstTime(sentToken : JWTCustomClaimBlueprint,uid?:string ,){
   const businessStatus : BusinessStatus = sentToken.cob[sentToken.currentBussiness];
   sentToken.appVersion = 1;
   businessStatus.createdAt = Date.now()
   businessStatus.status = "Trial";
   // other data not needed. 
  setCustomUserClaims(//uid,
     sentToken);
}
