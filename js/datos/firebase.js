// Conexión con el proyecto de Firebase.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// Estos datos identifican al proyecto y son públicos; no dan acceso por sí solos.
const firebaseConfig={apiKey:'AIzaSyDWUBJv5BNnBqA7kfgUxhIeVBmkKqU3LcQ',authDomain:'perfumesitzy.firebaseapp.com',projectId:'perfumesitzy',appId:'1:1065388605554:web:7786408455211373d9c2eb'};
// Cuenta que puede ver la auditoría.
export const ADMIN_UID='jyT2slPVWqa5r3CwG0rvO6XzN8i2';
// Inventario único que ven y editan todas las cuentas autorizadas (documento de la colección "inventarios").
// Es el de la cuenta administradora, para conservar los datos que ya existían.
export const INVENTARIO_ID=ADMIN_UID;

const app=initializeApp(firebaseConfig);
export const auth=getAuth(app),fs=getFirestore(app);
