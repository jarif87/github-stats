import { AccountDurationTrophy, AllSuperRankTrophy, AncientAccountTrophy, Joined2020Trophy, LongTimeAccountTrophy, MultipleLangTrophy, MultipleOrganizationsTrophy, OGAccountTrophy, TotalCommitTrophy, TotalFollowerTrophy, TotalIssueTrophy, TotalPullRequestTrophy, TotalRepositoryTrophy, TotalReviewsTrophy, TotalStarTrophy, } from "./trophy.js";
import { RANK, RANK_ORDER } from "./utils.js";
export class TrophyList {
    trophies = new Array();
    constructor(userInfo) {
        // Base trophies
        this.trophies.push(new TotalStarTrophy(userInfo.totalStargazers), new TotalCommitTrophy(userInfo.totalCommits), new TotalFollowerTrophy(userInfo.totalFollowers), new TotalIssueTrophy(userInfo.totalIssues), new TotalPullRequestTrophy(userInfo.totalPullRequests), new TotalRepositoryTrophy(userInfo.totalRepositories), new TotalReviewsTrophy(userInfo.totalReviews));
        // Secret trophies
        this.trophies.push(new AllSuperRankTrophy(this.isAllSRank), new MultipleLangTrophy(userInfo.languageCount), new LongTimeAccountTrophy(userInfo.durationYear), new AncientAccountTrophy(userInfo.ancientAccount), new OGAccountTrophy(userInfo.ogAccount), new Joined2020Trophy(userInfo.joined2020), new MultipleOrganizationsTrophy(userInfo.totalOrganizations), new AccountDurationTrophy(userInfo.durationDays));
    }
    get length() {
        return this.trophies.length;
    }
    get getArray() {
        return this.trophies;
    }
    get isAllSRank() {
        return this.trophies.every((trophy) => trophy.rank.slice(0, 1) == RANK.S)
            ? 1
            : 0;
    }
    filterByHidden() {
        this.trophies = this.trophies.filter((trophy) => !trophy.hidden || trophy.rank !== RANK.UNKNOWN);
    }
    filterByTitles(titles) {
        this.trophies = this.trophies.filter((trophy) => {
            return trophy.filterTitles.some((title) => titles.includes(title));
        });
    }
    filterByRanks(ranks) {
        if (ranks.filter((rank) => rank.includes("-")).length !== 0) {
            this.trophies = this.trophies.filter((trophy) => !ranks.map((rank) => rank.substring(1)).includes(trophy.rank));
            return;
        }
        this.trophies = this.trophies.filter((trophy) => ranks.includes(trophy.rank));
    }
    filterByExclusionTitles(titles) {
        const excludeTitles = titles.filter((title) => title.startsWith("-")).map((title) => title.substring(1));
        if (excludeTitles.length > 0) {
            this.trophies = this.trophies.filter((trophy) => !excludeTitles.includes(trophy.title));
        }
    }
    sortByRank() {
        this.trophies = this.trophies.toSorted((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank));
    }
}
