'use strict';

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld(
  'compteClairDesktop',
  Object.freeze({
    isDesktop: true,
    platform: process.platform,
  }),
);
