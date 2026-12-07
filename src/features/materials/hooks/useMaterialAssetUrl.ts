import { useEffect, useState } from 'react'
import { getMaterialAsset } from '../services/materialAssets'

export function useMaterialAssetUrl(assetId:string|null){const[state,setState]=useState<{id:string;url:string}|null>(null);useEffect(()=>{let active=true,current:string|null=null;if(!assetId)return;getMaterialAsset(assetId).then(blob=>{if(!active||!blob)return;current=URL.createObjectURL(blob);setState({id:assetId,url:current})}).catch(()=>undefined);return()=>{active=false;if(current)URL.revokeObjectURL(current)}},[assetId]);return state?.id===assetId?state.url:null}
