import { World, setWorldConstructor, type IWorldOptions } from '@cucumber/cucumber';
import type { Page, Response } from 'playwright';
import type { BrowserSession } from './browserLauncher';
import type { EnvConfig } from './config';
import type { ViewportProfile } from './profiles';
import { Properties } from './properties';
import { ArticlePage } from '../pages/ArticlePage';
import { ChannelPage } from '../pages/ChannelPage';
import { HomePage } from '../pages/HomePage';
import { NavigationPage } from '../pages/NavigationPage';

export interface PageObjects {
  home: HomePage;
  article: ArticlePage;
  channel: ChannelPage;
  navigation: NavigationPage;
}

export class CustomWorld extends World {
  session!: BrowserSession;
  page!: Page;
  profile!: ViewportProfile;
  config!: EnvConfig;
  lastResponse: Response | null = null;
  loggedIn = false;
  props: Properties = Properties.load();

  private pageObjects?: Partial<PageObjects>;

  constructor(options: IWorldOptions) {
    super(options);
  }

  /** Page_Objects built lazily for this scenario's page. */
  get pages(): PageObjects {
    const cache = (this.pageObjects ??= {});
    const world = this;
    const make = <K extends keyof PageObjects>(key: K, create: () => PageObjects[K]): PageObjects[K] =>
      (cache[key] ??= create()) as PageObjects[K];
    return {
      get home() {
        return make('home', () => new HomePage(world.page, world.profile));
      },
      get article() {
        return make('article', () => new ArticlePage(world.page, world.profile));
      },
      get channel() {
        return make('channel', () => new ChannelPage(world.page, world.profile));
      },
      get navigation() {
        return make('navigation', () => new NavigationPage(world.page, world.profile));
      },
    };
  }
}

setWorldConstructor(CustomWorld);
