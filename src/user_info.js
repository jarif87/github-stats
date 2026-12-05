export class UserInfo {
    totalCommits;
    totalFollowers;
    totalIssues;
    totalOrganizations;
    totalPullRequests;
    totalReviews;
    totalStargazers;
    totalRepositories;
    languageCount;
    durationYear;
    durationDays;
    ancientAccount;
    joined2020;
    ogAccount;
    static fromCombined(data) {
        return new UserInfo(data, data, data, data);
    }
    constructor(userActivity, userIssue, userPullRequest, userRepository) {
        const totalCommits = userActivity.contributionsCollection.restrictedContributionsCount +
            userActivity.contributionsCollection.totalCommitContributions;
        const totalStargazers = userRepository.repositories.nodes.reduce((prev, node) => {
            return prev + node.stargazerCount;
        }, 0);
        const languages = new Set();
        userRepository.repositories.nodes.forEach((node) => {
            if (node.languages.nodes != undefined) {
                node.languages.nodes.forEach((node) => {
                    if (node != undefined) {
                        languages.add(node.name);
                    }
                });
            }
        });
        // Find the earliest repository creation date
        let earliestRepoDate = userActivity.createdAt; // start with the oldest possible
        earliestRepoDate = userRepository.repositories.nodes.reduce((earliest, node) => {
            return new Date(node.createdAt).getTime() < new Date(earliest).getTime()
                ? node.createdAt
                : earliest;
        }, earliestRepoDate);
        const durationTime = new Date().getTime() -
            new Date(earliestRepoDate).getTime();
        const durationYear = new Date(durationTime).getUTCFullYear() - 1970;
        const durationDays = Math.floor(durationTime / (1000 * 60 * 60 * 24) / 100);
        const ancientAccount = new Date(earliestRepoDate).getUTCFullYear() <= 2010
            ? 1
            : 0;
        const joined2020 = new Date(earliestRepoDate).getUTCFullYear() == 2020 ? 1 : 0;
        const ogAccount = new Date(earliestRepoDate).getUTCFullYear() <= 2008 ? 1 : 0;
        this.totalCommits = totalCommits;
        this.totalFollowers = userActivity.followers.totalCount;
        this.totalIssues = userIssue.openIssues.totalCount +
            userIssue.closedIssues.totalCount;
        this.totalOrganizations = userActivity.organizations.totalCount;
        this.totalPullRequests = userPullRequest.pullRequests.totalCount;
        this.totalReviews =
            userActivity.contributionsCollection.totalPullRequestReviewContributions;
        this.totalStargazers = totalStargazers;
        this.totalRepositories = userRepository.repositories.totalCount;
        this.languageCount = languages.size;
        this.durationYear = durationYear;
        this.durationDays = durationDays;
        this.ancientAccount = ancientAccount;
        this.joined2020 = joined2020;
        this.ogAccount = ogAccount;
    }
}
